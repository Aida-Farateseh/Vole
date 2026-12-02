import importlib.util
import json
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "compatibility-check.py"
SPEC = importlib.util.spec_from_file_location("compatibility_check", SCRIPT)
compatibility_check = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(compatibility_check)


class CompatibilityCheckTests(unittest.TestCase):
    def test_sources_distinguish_git_archive_and_unknown(self) -> None:
        for source in ("git", "github", "gitlab", "azure"):
            with self.subTest(source=source):
                self.assertEqual("git", compatibility_check.classify_source(source))
        self.assertEqual("archive", compatibility_check.classify_source("zip"))
        self.assertEqual("unknown", compatibility_check.classify_source("svn"))

    def test_device_systems_remain_distinct(self) -> None:
        expected = {
            "Windows": "windows",
            "Darwin": "macos",
            "Linux": "linux",
            "Android": "android",
            "iOS": "ios",
        }
        for system, tag in expected.items():
            with self.subTest(system=system):
                self.assertEqual(tag, compatibility_check.classify_device(system))
        self.assertEqual("unknown", compatibility_check.classify_device("unknown"))

    def test_local_ci_and_unknown_environments_are_distinguished(self) -> None:
        self.assertEqual("local", compatibility_check.classify_environment("developer"))
        self.assertEqual("ci", compatibility_check.classify_environment("GitHub Actions"))
        self.assertEqual("unknown", compatibility_check.classify_environment("container"))

    def test_missing_java_home_reports_cause_and_windows_intellij_fix(self) -> None:
        diagnostics = compatibility_check.java_setup_diagnostics(
            r"C:\missing\jdk",
            None,
            None,
            "Windows",
        )
        self.assertEqual(1, len(diagnostics))
        self.assertEqual("jdk-root-missing", diagnostics[0]["tag"])
        rendered = compatibility_check.format_diagnostics(diagnostics)
        self.assertIn("[jdk-root-missing] Cause: JAVA_HOME points to a missing JDK root", rendered)
        self.assertIn("Resolution: Install the JDK", rendered)
        self.assertIn("Project SDK", rendered)

    def test_jre_root_without_compiler_reports_that_a_full_jdk_is_needed(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            binary_dir = root / "bin"
            binary_dir.mkdir()
            (binary_dir / "java.exe").touch()
            diagnostics = compatibility_check.java_setup_diagnostics(
                str(root),
                None,
                None,
                "Windows",
            )
        self.assertEqual(1, len(diagnostics))
        self.assertEqual("jdk-root-incomplete", diagnostics[0]["tag"])
        self.assertIn("may point to a JRE instead of a JDK", diagnostics[0]["cause"])
        self.assertIn("Resolution:", compatibility_check.format_diagnostics(diagnostics))

    def test_jdk_missing_from_java_home_and_path_is_actionable(self) -> None:
        diagnostics = compatibility_check.java_setup_diagnostics(None, None, None, "Linux")
        self.assertEqual("jdk-not-on-path", diagnostics[0]["tag"])
        rendered = compatibility_check.format_diagnostics(diagnostics)
        self.assertIn("Cause:", rendered)
        self.assertIn("Resolution:", rendered)
        self.assertIn("add its bin directory to PATH", rendered)

    def test_valid_jdk_root_has_no_diagnostic(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            binary_dir = root / "bin"
            binary_dir.mkdir()
            (binary_dir / "java.exe").touch()
            (binary_dir / "javac.exe").touch()
            diagnostics = compatibility_check.java_setup_diagnostics(
                str(root),
                None,
                None,
                "Windows",
            )
        self.assertEqual([], diagnostics)

    def test_all_supported_dimension_tags_are_defined_in_defaults(self) -> None:
        dimensions = compatibility_check.load_compatibility_data()["dimensions"]
        expected = {
            "reported_source": {"git", "archive", "unknown"},
            "device_system": {"windows", "macos", "linux", "android", "ios", "mobile", "unknown"},
            "environment": {"local", "ci", "unknown"},
        }
        for dimension, tags in expected.items():
            with self.subTest(dimension=dimension):
                definitions = dimensions[dimension]
                self.assertEqual(tags, {definition["tag"] for definition in definitions})
                self.assertTrue(all(definition["definition"] for definition in definitions))

    def test_every_jdk_diagnostic_tag_has_a_cause_and_resolution(self) -> None:
        diagnostics = compatibility_check.load_compatibility_data()["diagnostics"]
        self.assertEqual(
            {"jdk-root-missing", "jdk-root-incomplete", "jdk-not-on-path"},
            {diagnostic["tag"] for diagnostic in diagnostics},
        )
        self.assertTrue(all(diagnostic["cause"] and diagnostic["resolution"] for diagnostic in diagnostics))

    def test_default_cases_define_tags_causes_and_resolutions(self) -> None:
        cases = compatibility_check.load_compatibility_data()["cases"]
        self.assertEqual(
            {
                "git-hooks-disabled",
                "ci-local-gates-differ",
                "archive-missing-git-metadata",
                "unknown-source",
                "mobile-runtime-unsupported",
            },
            {case["tag"] for case in cases},
        )
        self.assertEqual(5, len(cases))
        self.assertTrue(all(case["cause"] and case["resolution"] for case in cases))

    def test_default_resources_are_valid_json_and_complete(self) -> None:
        defaults = compatibility_check.load_defaults()
        self.assertEqual(
            {"missing-tool", "git-clone", "archive-clone", "desktop", "mobile"},
            {default["name"] for default in defaults},
        )
        self.assertTrue(all(default["resource"].strip() for default in defaults))

    def test_report_covers_distinct_source_device_and_environment_combinations(self) -> None:
        rows = compatibility_check.compatibility_report()
        observed = {
            (row["reported_source"], row["device_system"], row["environment"])
            for row in rows
        }
        self.assertEqual(
            {
                ("git", "windows", "local"),
                ("git", "linux", "ci"),
                ("archive", "macos", "local"),
                ("unknown", "unknown", "unknown"),
                ("git", "android", "unknown"),
            },
            observed,
        )
        self.assertEqual(5, len(rows))
        self.assertTrue(
            all(
                row["difference_tag"] and row["cause"] and row["resolution"] and row["default_resource"]
                for row in rows
            )
        )

    def test_generated_report_has_five_scenario_rows_with_distinct_tags(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            report = Path(directory) / "occured.md"
            compatibility_check.write_report(report)
            lines = report.read_text(encoding="utf-8").splitlines()
            data_rows = [line for line in lines if line.startswith("| ")][2:]
            self.assertEqual(5, len(data_rows))
            self.assertIn("| git | windows | local |", data_rows[0])
            self.assertIn("| git | linux | ci |", data_rows[1])
            self.assertIn("| archive | macos | local |", data_rows[2])
            self.assertIn("| unknown | unknown | unknown |", data_rows[3])
            self.assertIn("| git | android | unknown |", data_rows[4])
            self.assertIn("| git-hooks-disabled |", data_rows[0])
            self.assertIn("Git hooks are not enabled", data_rows[0])
            self.assertIn("Run git config core.hooksPath .githooks", data_rows[0])


if __name__ == "__main__":
    unittest.main()
