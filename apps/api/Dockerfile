FROM docker.io/library/maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
COPY src/main src/main
RUN mvn --batch-mode --no-transfer-progress -DskipTests package

FROM docker.io/library/eclipse-temurin:21-jre-alpine
RUN addgroup -S -g 10001 puruz && adduser -S -G puruz -u 10001 puruz \
    && mkdir -p /var/lib/puruz/uploads \
    && chown puruz:puruz /var/lib/puruz/uploads && chmod 700 /var/lib/puruz/uploads
WORKDIR /app
COPY --from=build /src/target/*.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
