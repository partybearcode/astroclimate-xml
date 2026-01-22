// AstroClimate XML API server.

const express = require("express");
const http = require("http");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const xmlparser = require("express-xml-bodyparser");
const validator = require("xsd-schema-validator");
const { DOMParser, XMLSerializer } = require("xmldom");

const app = express();
const server = http.createServer(app);

app.use(cors());

// IMPORTANT: express-xml-bodyparser gives req.rawBody (needed for XSD validation)
app.use(xmlparser({ explicitArray: false }));

const schemaPath = path.resolve(__dirname, "xsd", "AstroClimate.xsd");
const NS = "https://example.org/astroclimate";

// In-memory "DB"
let userProfilesXml = `<?xml version="1.0" encoding="UTF-8"?>
<acr:UserProfiles xmlns:acr="${NS}"></acr:UserProfiles>`;

let fieldReportsXml = `<?xml version="1.0" encoding="UTF-8"?>
<acr:FieldReports xmlns:acr="${NS}"></acr:FieldReports>`;

function validateAgainstXsd(xmlString, cb) {
  validator.validateXML(xmlString, schemaPath, function (err, result) {
    if (err) return cb(err);
    return cb(null, result);
  });
}

function appendXmlNode(containerXmlString, containerTagName, nodeToAppend) {
  const parser = new DOMParser();
  const serializer = new XMLSerializer();

  const containerDoc = parser.parseFromString(containerXmlString, "application/xml");
  const containerEl =
    containerDoc.getElementsByTagNameNS(NS, containerTagName)[0] ||
    containerDoc.getElementsByTagName(`acr:${containerTagName}`)[0] ||
    containerDoc.getElementsByTagName(containerTagName)[0];
  containerEl.appendChild(nodeToAppend);

  return serializer.serializeToString(containerDoc);
}

function loadSeedXml(filePath, rootName) {
  try {
    const xmlString = fs.readFileSync(filePath, "utf8");
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, "application/xml");
    return (
      doc.getElementsByTagNameNS(NS, rootName)[0] ||
      doc.getElementsByTagName(`acr:${rootName}`)[0] ||
      doc.getElementsByTagName(rootName)[0]
    );
  } catch (err) {
    console.warn(`Seed XML not loaded (${filePath}):`, err.message || err);
    return null;
  }
}

const userSeed = loadSeedXml(path.resolve(__dirname, "xml", "UserProfile.xml"), "UserProfile");
if (userSeed) {
  userProfilesXml = appendXmlNode(userProfilesXml, "UserProfiles", userSeed);
}

const reportSeed = loadSeedXml(path.resolve(__dirname, "xml", "FieldReport.xml"), "FieldReport");
if (reportSeed) {
  fieldReportsXml = appendXmlNode(fieldReportsXml, "FieldReports", reportSeed);
}

// -------- USERS --------

app.get("/api/v1/users", (req, res) => {
  res.set("Content-Type", "application/xml").send(userProfilesXml);
});

app.post("/api/v1/users", (req, res) => {
  const reqRawBody = req.rawBody;

  validateAgainstXsd(reqRawBody, (err) => {
    if (err) {
      console.error("XSD validation error (UserProfile):", err.message || err);
      return res.status(400).set("Content-Type", "application/xml")
        .send(`<response>Invalid XML (UserProfile)</response>`);
    }

    const parser = new DOMParser();
    const userDoc = parser.parseFromString(reqRawBody, "application/xml");

    // Root is acr:UserProfile
    const userProfileNode = userDoc.getElementsByTagNameNS(NS, "UserProfile")[0]
      || userDoc.getElementsByTagName("acr:UserProfile")[0]
      || userDoc.getElementsByTagName("UserProfile")[0];

    if (!userProfileNode) {
      return res.status(400).set("Content-Type", "application/xml")
        .send(`<response>Root element must be UserProfile</response>`);
    }

    userProfilesXml = appendXmlNode(userProfilesXml, "UserProfiles", userProfileNode);

    return res.set("Content-Type", "application/xml")
      .send(`<response>Added UserProfile</response>`);
  });
});

// -------- REPORTS --------

app.get("/api/v1/reports", (req, res) => {
  res.set("Content-Type", "application/xml").send(fieldReportsXml);
});

app.post("/api/v1/reports", (req, res) => {
  const reqRawBody = req.rawBody;

  validateAgainstXsd(reqRawBody, (err) => {
    if (err) {
      console.error("XSD validation error (FieldReport):", err.message || err);
      return res.status(400).set("Content-Type", "application/xml")
        .send(`<response>Invalid XML (FieldReport)</response>`);
    }

    const parser = new DOMParser();
    const reportDoc = parser.parseFromString(reqRawBody, "application/xml");

    const reportNode = reportDoc.getElementsByTagNameNS(NS, "FieldReport")[0]
      || reportDoc.getElementsByTagName("acr:FieldReport")[0]
      || reportDoc.getElementsByTagName("FieldReport")[0];

    if (!reportNode) {
      return res.status(400).set("Content-Type", "application/xml")
        .send(`<response>Root element must be FieldReport</response>`);
    }

    fieldReportsXml = appendXmlNode(fieldReportsXml, "FieldReports", reportNode);

    return res.set("Content-Type", "application/xml")
      .send(`<response>Added FieldReport</response>`);
  });
});

server.listen(1337, () => {
  console.log("AstroClima RESTful XML API listening on port 1337");
});
