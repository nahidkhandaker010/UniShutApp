# UniShut backend

Spring Boot / Java 17. Entry point: `com.unishut.UniShutApplication`.
See the repository README for setup, database profiles and root run commands.

```powershell
mvn spring-boot:run
mvn clean verify
```

The default development profile uses a local H2 file in `data/`. Base configuration retains
MySQL support. The backend can start the sibling Frontend automatically;
set `unishut.frontend.enabled=false` when running servers separately.
REST base: http://localhost:8080/api; GPS TCP: 9090.
