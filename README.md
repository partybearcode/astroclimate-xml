# AstroClimate XML Client + API

## Description (App + API)

AstroClimate is a small XML-based system composed of:

- A Node.js API that receives and validates XML against an XSD schema.
- A static web client (HTML/CSS/JS) that creates and submits XML payloads.

The goal is to practice building and validating structured XML messages between a client and a RESTful service. The API focuses on two domain concepts: user profiles and field reports. The client provides forms to create both and a feed area to review the XML data returned by the API.

This project is inspired by NASA POWER (Prediction Of Worldwide Energy Resources) open data. The idea is to model a small “field telemetry” workflow that could be driven by NASA POWER environmental observations (temperature, wind, humidity, sky conditions, UV index, etc.). While this project uses local XML payloads, the data model and terminology are aligned with the kind of climate and weather measurements available through the NASA POWER API.

## Data Exchanged Between App and API

The data exchanged is XML and follows the AstroClimate schema (`api/xsd/AstroClimate.xsd`). The observation fields in the field reports are designed to mirror the kind of meteorological variables available via NASA POWER, which makes it easy to extend the API later to ingest live NASA POWER responses and transform them into valid XML.

### User Profile XML
A user profile contains:

- User identity (UserId, DisplayName, Email, CreatedAt)
- Preferences (Units system, Activity, Alerts)
- Device details (Platform, AppVersion, Locale)

Example (shortened):

```xml
<acr:UserProfile xmlns:acr="https://example.org/astroclimate">
  <acr:User>
    <acr:UserId>u-2026-00012</acr:UserId>
    <acr:DisplayName>Ana</acr:DisplayName>
    <acr:Email>ana@example.com</acr:Email>
    <acr:CreatedAt>2026-01-19T10:15:00Z</acr:CreatedAt>
  </acr:User>
  <acr:Preferences>
    <acr:Units system="metric" />
    <acr:Activity>hiking</acr:Activity>
  </acr:Preferences>
  <acr:Device>
    <acr:Platform>android</acr:Platform>
  </acr:Device>
</acr:UserProfile>
```

### Field Report XML
A field report contains:

- Report identity (ReportId, UserId, CapturedAt)
- Location and coordinates (Name, Lat, Lon)
- Activity and optional observations (Sky, TemperatureC, WindKmh, HumidityPct, UVIndex, etc.)
- Optional data sources and media

Example (shortened):

```xml
<acr:FieldReport xmlns:acr="https://example.org/astroclimate">
  <acr:ReportId>r-2026-01-19-0007</acr:ReportId>
  <acr:UserId>u-2026-00012</acr:UserId>
  <acr:CapturedAt>2026-01-19T10:45:30Z</acr:CapturedAt>
  <acr:Location>
    <acr:Name>Casa de Campo</acr:Name>
    <acr:Coordinates>
      <acr:Lat>40.417</acr:Lat>
      <acr:Lon>-3.747</acr:Lon>
    </acr:Coordinates>
  </acr:Location>
  <acr:Activity>running</acr:Activity>
</acr:FieldReport>
```

## XML Validation Evidence (Well-formed + Valid)

## Screenshots

### Form entry

![Create user profile](web/img/create_user.png)
![Create field report](web/img/create_report.png)

### Data shown in the client

![Show users and reports](web/img/show_users_and_reports.png)

### XML validation (well-formed + XSD valid)

![UserProfile validation](web/img/user_validation.png)
![FieldReport validation](web/img/report_validation.png)

## Run Instructions

### API

```bash
cd api
npm install
node index.js
```

### Client

Open `web/index.html` in your browser.

## Project Structure

- `api/` Node.js XML API
- `api/xml/` sample XML payloads
- `api/xsd/` XML Schema
- `web/` HTML/CSS/JS client

## Tools and Websites Used

- https://github.com/tcrurav/XmlRESTfulNodeJSfromJS
- https://github.com/tcrurav/D3EnIonic
- https://code.visualstudio.com/
- https://www.w3.org/XML/Schema
- https://power.larc.nasa.gov/
- https://api.nasa.gov/
- https://www.postman.com/
- https://git-scm.com/
- https://codepen.io/

