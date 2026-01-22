// AstroClimate XML client

const API_BASE = "http://localhost:1337/api/v1";
const NS = "https://example.org/astroclimate";
const XSI = "http://www.w3.org/2001/XMLSchema-instance";
const SCHEMA_LOCATION = `${NS} ../api/xsd/AstroClimate.xsd`;

window.onload = initialize;

function initialize() {
  downloadAllUserProfiles();
  downloadAllFieldReports();
  document.getElementById("form-user-profile").addEventListener("submit", createUserProfile);
  document.getElementById("form-field-report").addEventListener("submit", createFieldReport);
}

function resetErrors(formId) {
  const form = document.getElementById(formId);
  Array.from(form.querySelectorAll(".field-error")).forEach((el) => {
    el.style.display = "none";
  });
}

function showError(errorId) {
  document.getElementById(errorId).style.display = "block";
}

function escapeXml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toIsoDate(value) {
  if (!value) return "";
  return new Date(value).toISOString();
}

function validateEmail(value) {
  const regex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  return regex.test(value);
}

function validateRequired(value) {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function validateDecimal(value) {
  if (!validateRequired(value)) return false;
  return !Number.isNaN(Number(value));
}

// -------- USER PROFILES --------

function validateUserProfile(form) {
  resetErrors("form-user-profile");
  let ok = true;

  if (!validateRequired(form.userId.value)) {
    showError("error-user-id");
    ok = false;
  }
  if (!validateRequired(form.displayName.value)) {
    showError("error-display-name");
    ok = false;
  }
  if (!validateRequired(form.email.value) || !validateEmail(form.email.value)) {
    showError("error-email");
    ok = false;
  }
  if (!validateRequired(form.createdAt.value)) {
    showError("error-created-at");
    ok = false;
  }
  if (!validateRequired(form.unitsSystem.value)) {
    showError("error-units-system");
    ok = false;
  }
  if (!validateRequired(form.platform.value)) {
    showError("error-platform");
    ok = false;
  }

  return ok;
}

function buildUserProfileXml(form) {
  const alerts = [];
  if (validateRequired(form.maxWindKmh.value)) {
    alerts.push(`<acr:MaxWindKmh>${escapeXml(form.maxWindKmh.value)}</acr:MaxWindKmh>`);
  }
  if (validateRequired(form.minTempC.value)) {
    alerts.push(`<acr:MinTempC>${escapeXml(form.minTempC.value)}</acr:MinTempC>`);
  }
  if (validateRequired(form.maxUVIndex.value)) {
    alerts.push(`<acr:MaxUVIndex>${escapeXml(form.maxUVIndex.value)}</acr:MaxUVIndex>`);
  }

  const activity = validateRequired(form.activity.value)
    ? `<acr:Activity>${escapeXml(form.activity.value)}</acr:Activity>`
    : "";

  const alertsBlock = alerts.length
    ? `<acr:Alerts>${alerts.join("")}</acr:Alerts>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>` +
    `<acr:UserProfile xmlns:acr="${NS}" xmlns:xsi="${XSI}" ` +
    `xsi:schemaLocation="${SCHEMA_LOCATION}" version="1.0">` +
    `<acr:User>` +
    `<acr:UserId>${escapeXml(form.userId.value)}</acr:UserId>` +
    `<acr:DisplayName>${escapeXml(form.displayName.value)}</acr:DisplayName>` +
    `<acr:Email>${escapeXml(form.email.value)}</acr:Email>` +
    `<acr:CreatedAt>${escapeXml(toIsoDate(form.createdAt.value))}</acr:CreatedAt>` +
    `</acr:User>` +
    `<acr:Preferences>` +
    `<acr:Units system="${escapeXml(form.unitsSystem.value)}"/>` +
    activity +
    alertsBlock +
    `</acr:Preferences>` +
    `<acr:Device>` +
    `<acr:Platform>${escapeXml(form.platform.value)}</acr:Platform>` +
    `${validateRequired(form.appVersion.value) ? `<acr:AppVersion>${escapeXml(form.appVersion.value)}</acr:AppVersion>` : ""}` +
    `${validateRequired(form.locale.value) ? `<acr:Locale>${escapeXml(form.locale.value)}</acr:Locale>` : ""}` +
    `</acr:Device>` +
    `</acr:UserProfile>`;
}

function createUserProfile(event) {
  event.preventDefault();
  const form = event.target;

  if (!validateUserProfile(form)) return;

  const request = new XMLHttpRequest();
  request.open("POST", `${API_BASE}/users`, true);
  request.onreadystatechange = function () {
    if (request.readyState === 4 && request.status === 200) {
      downloadAllUserProfiles();
      form.reset();
    }
  };
  request.setRequestHeader("Content-Type", "text/xml");
  request.send(buildUserProfileXml(form));
}

function downloadAllUserProfiles() {
  const request = new XMLHttpRequest();
  request.open("GET", `${API_BASE}/users`, true);
  request.onload = function () {
    showAllUserProfiles(this.response);
  };
  request.send();
}

function showAllUserProfiles(data) {
  const parser = new DOMParser();
  const xmlData = parser.parseFromString(data, "text/xml");
  const profiles = xmlData.getElementsByTagNameNS(NS, "UserProfile");

  let result = "";
  for (let i = 0; i < profiles.length; i += 1) {
    const profile = profiles[i];
    const displayName = getText(profile, "DisplayName");
    const email = getText(profile, "Email");
    const userId = getText(profile, "UserId");
    const createdAt = getText(profile, "CreatedAt");
    const activity = getText(profile, "Activity");

    result +=
      `<div class="card mt-2">` +
      `<div class="card-body">` +
      `<h4 class="card-title">${escapeXml(displayName) || "Unknown user"}</h4>` +
      `<p class="card-text">${escapeXml(email)}</p>` +
      `<p class="card-meta">ID: ${escapeXml(userId)} | Created: ${escapeXml(createdAt)}</p>` +
      `${activity ? `<p class="card-meta">Activity: ${escapeXml(activity)}</p>` : ""}` +
      `</div>` +
      `</div>`;
  }

  document.getElementById("user_profiles_show").innerHTML =
    result || `<p class="text-muted">No user profiles yet.</p>`;
}

// -------- FIELD REPORTS --------

function validateFieldReport(form) {
  resetErrors("form-field-report");
  let ok = true;

  if (!validateRequired(form.reportId.value)) {
    showError("error-report-id");
    ok = false;
  }
  if (!validateRequired(form.reportUserId.value)) {
    showError("error-report-user-id");
    ok = false;
  }
  if (!validateRequired(form.capturedAt.value)) {
    showError("error-captured-at");
    ok = false;
  }
  if (!validateRequired(form.activityReport.value)) {
    showError("error-report-activity");
    ok = false;
  }
  if (!validateDecimal(form.lat.value)) {
    showError("error-lat");
    ok = false;
  }
  if (!validateDecimal(form.lon.value)) {
    showError("error-lon");
    ok = false;
  }

  return ok;
}

function buildFieldReportXml(form) {
  const observations = [];
  if (validateRequired(form.sky.value)) {
    observations.push(`<acr:Sky>${escapeXml(form.sky.value)}</acr:Sky>`);
  }
  if (validateRequired(form.temperatureC.value)) {
    observations.push(`<acr:TemperatureC>${escapeXml(form.temperatureC.value)}</acr:TemperatureC>`);
  }
  if (validateRequired(form.windKmh.value)) {
    observations.push(`<acr:WindKmh>${escapeXml(form.windKmh.value)}</acr:WindKmh>`);
  }
  if (validateRequired(form.humidityPct.value)) {
    observations.push(`<acr:HumidityPct>${escapeXml(form.humidityPct.value)}</acr:HumidityPct>`);
  }
  if (validateRequired(form.uvIndex.value)) {
    observations.push(`<acr:UVIndex>${escapeXml(form.uvIndex.value)}</acr:UVIndex>`);
  }
  if (validateRequired(form.notes.value)) {
    observations.push(`<acr:Notes>${escapeXml(form.notes.value)}</acr:Notes>`);
  }
  if (validateRequired(form.photoUrl.value)) {
    observations.push(`<acr:Media><acr:PhotoUrl>${escapeXml(form.photoUrl.value)}</acr:PhotoUrl></acr:Media>`);
  }

  const observationsBlock = observations.length
    ? `<acr:Observations>${observations.join("")}</acr:Observations>`
    : "";

  const dataSourcesBlock = validateRequired(form.sourceType.value)
    ? `<acr:DataSources>` +
      `<acr:Source type="${escapeXml(form.sourceType.value)}">` +
      `${validateRequired(form.sourceDescription.value) ? `<acr:Description>${escapeXml(form.sourceDescription.value)}</acr:Description>` : ""}` +
      `</acr:Source>` +
      `</acr:DataSources>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>` +
    `<acr:FieldReport xmlns:acr="${NS}" xmlns:xsi="${XSI}" ` +
    `xsi:schemaLocation="${SCHEMA_LOCATION}" version="1.0">` +
    `<acr:ReportId>${escapeXml(form.reportId.value)}</acr:ReportId>` +
    `<acr:UserId>${escapeXml(form.reportUserId.value)}</acr:UserId>` +
    `<acr:CapturedAt>${escapeXml(toIsoDate(form.capturedAt.value))}</acr:CapturedAt>` +
    `<acr:Location>` +
    `${validateRequired(form.locationName.value) ? `<acr:Name>${escapeXml(form.locationName.value)}</acr:Name>` : ""}` +
    `<acr:Coordinates>` +
    `<acr:Lat>${escapeXml(form.lat.value)}</acr:Lat>` +
    `<acr:Lon>${escapeXml(form.lon.value)}</acr:Lon>` +
    `</acr:Coordinates>` +
    `</acr:Location>` +
    `<acr:Activity>${escapeXml(form.activityReport.value)}</acr:Activity>` +
    observationsBlock +
    dataSourcesBlock +
    `</acr:FieldReport>`;
}

function createFieldReport(event) {
  event.preventDefault();
  const form = event.target;

  if (!validateFieldReport(form)) return;

  const request = new XMLHttpRequest();
  request.open("POST", `${API_BASE}/reports`, true);
  request.onreadystatechange = function () {
    if (request.readyState === 4 && request.status === 200) {
      downloadAllFieldReports();
      form.reset();
    }
  };
  request.setRequestHeader("Content-Type", "text/xml");
  request.send(buildFieldReportXml(form));
}

function downloadAllFieldReports() {
  const request = new XMLHttpRequest();
  request.open("GET", `${API_BASE}/reports`, true);
  request.onload = function () {
    showAllFieldReports(this.response);
  };
  request.send();
}

function showAllFieldReports(data) {
  const parser = new DOMParser();
  const xmlData = parser.parseFromString(data, "text/xml");
  const reports = xmlData.getElementsByTagNameNS(NS, "FieldReport");

  let result = "";
  for (let i = 0; i < reports.length; i += 1) {
    const report = reports[i];
    const reportId = getText(report, "ReportId");
    const userId = getText(report, "UserId");
    const capturedAt = getText(report, "CapturedAt");
    const locationName = getText(report, "Name");
    const activity = getText(report, "Activity");
    const temperature = getText(report, "TemperatureC");
    const wind = getText(report, "WindKmh");
    const sky = getText(report, "Sky");

    result +=
      `<div class="card mt-2">` +
      `<div class="card-body">` +
      `<h4 class="card-title">${escapeXml(locationName) || "Field report"}</h4>` +
      `<p class="card-text">Activity: ${escapeXml(activity)}</p>` +
      `<p class="card-meta">Report: ${escapeXml(reportId)} | User: ${escapeXml(userId)}</p>` +
      `<p class="card-meta">Captured: ${escapeXml(capturedAt)}</p>` +
      `<p class="card-meta">${sky ? `Sky: ${escapeXml(sky)}` : ""}${temperature ? ` | Temp: ${escapeXml(temperature)}C` : ""}${wind ? ` | Wind: ${escapeXml(wind)} km/h` : ""}</p>` +
      `</div>` +
      `</div>`;
  }

  document.getElementById("field_reports_show").innerHTML =
    result || `<p class="text-muted">No field reports yet.</p>`;
}

// -------- XML HELPERS --------

function getText(parentNode, tagName) {
  const nsNode = parentNode.getElementsByTagNameNS(NS, tagName)[0];
  if (nsNode && nsNode.textContent !== null) return nsNode.textContent;
  const fallback = parentNode.getElementsByTagName(`acr:${tagName}`)[0] ||
    parentNode.getElementsByTagName(tagName)[0];
  return fallback ? fallback.textContent : "";
}
