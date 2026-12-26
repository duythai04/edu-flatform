FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build

WORKDIR /src

COPY server/ .

RUN dotnet restore EduPlatform.sln

RUN dotnet publish src/EduPlatform.API/EduPlatform.API.csproj \
    -c Release \
    -o /app/out \
    --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime

WORKDIR /app

COPY --from=build /app/out .

EXPOSE 8080

ENTRYPOINT ["dotnet", "EduPlatform.API.dll"]