FROM eclipse-temurin:25-jdk

WORKDIR /workspace

# This image runs verification only; Vole has no server port to expose.
COPY . .

RUN chmod +x ./mvnw

CMD ["./mvnw", "--batch-mode", "verify"]
