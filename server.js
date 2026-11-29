'use strict';

const express = require('express');
const http = require('http');
const request = require('request');
const puppeteer = require('puppeteer');
const fs = require('fs')

const app = express();
  
var twitterChange = function (req, res, next) {
  var userAgent = req.headers['user-agent'];
  if (userAgent.startsWith('facebookexternalhit/1.1') ||
  userAgent === 'Facebot' ||
  userAgent.startsWith('Twitterbot')) {
    var roadsideUrl = req.path;
    if (roadsideUrl.indexOf(".") > -1) {
      roadsideUrl = req.path.split(".")[0];
    }
    request('http://localhost:8443/roadsides?url=' + roadsideUrl, function (error, response, body) {
      try {
        var roadsideData = JSON.parse(body)[0];
        console.log(roadsideData);
      } catch (e) {
        next();
      }
      res.send("\n<!-- Social Tags -->\n<meta name=\"twitter:title\" content=\"" + roadsideData.name + 
        "\">\n<meta name=\"twitter:image:alt\" content=\"" + roadsideData.name + "\">\n<meta property=\"og:title\" content=\"" 
        + roadsideData.name + "\">\n<meta name=\"twitter:url\" content=\"" + "https://roadsideattractions.ca" + roadsideData.url 
        + "\">\n<meta property=\"og:url\" content=\"" + "http://roadsideattractions.ca" + roadsideData.url 
        + "\">\n<meta name=\"twitter:image:src\" content=\"" + "https://roadsideattractions.ca" + roadsideData.url + ".jpg" 
        + "\">\n<meta property=\"og:image\" content=\"" + ("https://roadsideattractions.ca" + roadsideData.url + ".jpg") + 
        "\">\n<meta name=\"twitter:description\" content=\"Large Canadian Roadside Attractions\">\n<meta name=\"twitter:card\" content=\"summary_large_image\">\n<meta name=\"twitter:site\" content=\"@Roadside_Canada\">\n<meta name=\"twitter:creator\" content=\"@Roadside_Canada\">\n<meta name=\"twitter:domain\" content=\"roadsideattractions.ca\">\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:site_name\" content=\"Large Canadian Roadside Attractions\">\n<meta property=\"og:locale\" content=\"en_US\">\n"
        );
    });
  } else {
    next();
  }
}

//app.use("/", twitterChange);

app.use("/", function (req, res, next) {
  //log
  console.log("Request:", req.url, req.ip, req.get("X-Forwarded-For"));

  //apply any needed redirects
  if (req.path.startsWith("/internal") || req.path.startsWith("/map")) {
      return next();
  }
  if (req.path.endsWith(".jpg") && (req.url.indexOf("/images") === -1)) {
    return res.redirect(302, "/images" + req.path);
  }
  if (req.url.indexOf("/images") > -1) {
    return next();
  }
  if (req.path.indexOf("spa") > - 1) {
    return next();
  }
  if (req.path.substr(0,9) !== "/roadside") {
    return res.redirect(301, "/roadside" + req.path);
  }
  if (req.path.split(".")[req.path.split(".").length - 1] === "htm") {
    return res.redirect(301, req.path + "l");
  }
  next();
});

app.use(express.static(__dirname, {extensions:["html"]}));

app.get("/roadside/map", (req, res) => res.redirect("/roadside/map.html"));

//Rerender Button (stubbed: the server no longer renders anything)
app.all(["/internal/render", "/internal/renderSuccess", "/internal/submitRender"], function (req, res) {
  res.status(410).send("Rendering is no longer available.");
});

app.get("/map/:map", (req, res, next) => {
  if (req.params.map.includes(".")) return next();
  fs.readFile("../east-wholesaler/maps/" + req.params.map + "-roadsides.kml", "utf-8", (err, data) => {
    if (err) return next();
    res.contentType("application/vnd.google-earth.kml+xml");
    res.send(data);
  });
});

http.createServer(app).listen(process.env.ROADPORT ? parseInt(process.env.ROADPORT, 10) : 80);

console.log('Started static server.');
