const express = require("express");
const mongoose = require("mongoose");
const { pushModel: najva } = require("../database/schemes/push");
function assetToUrl(asset) {
    return encodeURI(process.env.APP_URL + asset);
}
function sendSingleNotification(id,text, link,avatar) {
    try {
        najva.find({userId: id, type: 'website'}).then((subs)=>{
            let websiteSubscriptionCodes = subs.map(code => {
                return code.subscription
            });
            if (websiteSubscriptionCodes.length > 0) {
                var http = require("https");
                var options = {
                    "method": "POST",
                    "hostname": "app.najva.com",
                    "port": null,
                    "path": "/notification/api/v1/notifications/",
                    "headers": {
                        "authorization": "Token 54df9f001b9b3952c9f1b7da2f83821479e4a66b",
                        "content-type": "application/json",
                        "cache-control": "no-cache",
                    }
                };
                var req = http.request(options, function (res) {
                    var chunks = [];

                    res.on("data", function (chunk) {
                        chunks.push(chunk);
                    });

                    res.on("end", function () {
                        var body = Buffer.concat(chunks);

                    });
                });
                req.write(JSON.stringify({
                    api_key: '1d616353-f876-473a-a625-b8f9780890f3',
                    subscriber_tokens: websiteSubscriptionCodes,
                    title: 'film club',
                    body: text,
                    onclick_action: 'open-link',
                    url: 'https://filmclub.top' + link,
                    icon: 'https://filmclub.top/img/icons/maskable_icon_x512.png',
                }));
                req.end();
            }
        }).catch((err)=>{
            console.log(err)
        })
        najva.find({userId: id, type: 'application'}).then((subs)=>{
            let appSubscriptionCodes = subs.map(code => {
                return code.subscription
            });
            if (appSubscriptionCodes.length > 0) {
                var http = require("https");
                var options = {
                    "method": "POST",
                    "hostname": "app.najva.com",
                    "port": null,
                    "path": "/notification/api/v1/notifications/",
                    "headers": {
                        "authorization": "Token 54df9f001b9b3952c9f1b7da2f83821479e4a66b",
                        "content-type": "application/json",
                        "cache-control": "no-cache",
                    }
                };
                var req = http.request(options, function (res) {
                    var chunks = [];

                    res.on("data", function (chunk) {
                        chunks.push(chunk);
                    });

                    res.on("end", function () {
                        var body = Buffer.concat(chunks);
                    });
                });
                req.write(JSON.stringify({
                    api_key: '2925306f-54f0-4c20-9f0a-ad1843f63f75',
                    subscriber_tokens: appSubscriptionCodes,
                    title: 'film club',
                    body: text,
                    onclick_action: 'open-link',
                    url: 'https://filmclub.top' + link,
                    icon: avatar,
                }));
                req.end();
            }
        }).catch((err)=>{
            console.log(err)
        })
    }
    catch(e) {
        console.error(e)
    }

}

module.exports = {
    assetToUrl,
    sendSingleNotification
};
