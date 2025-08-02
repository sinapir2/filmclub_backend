const express = require("express");
const {validationResult, param, body} = require("express-validator");
const router = express.Router();
const axios = require('axios');
const { authenticateToken } = require("../database/jwt_token_fucntions");
const { UserModel: User } = require("../database/schemes/user");
const { downloadModel: download } = require("../database/schemes/downloadreq");
router.get('/byid/:imdb',
    param("imdb")
        .not()
        .isEmpty()
        .withMessage("IMDB ID of movie/series is required!")
        .matches(/^tt[0-9]{7,8}$/)
        .withMessage("Ilegall imdb id"),
    (req, res, next) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    errors: errors.array(),
                });
            }
            axios.get(`https://alefmovie.com/new-bot-api/?android=true&pg=links&IMDbID=${req.params.imdb}`)
                .then(response => {
                    res.send(response.data)
                })
                .catch(error => {
                    res.sendStatus(500);
                });
        } catch (err) {
            res.sendStatus(501);
        }
    });
router.post('/request',
    authenticateToken,
    body("imdbRate")
        .not()
        .isEmpty()
        .withMessage("Type should be specified"),
    body("movieTitle")
        .not()
        .isEmpty()
        .withMessage("movieTitle should be specified"),
    (req, res, next) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    errors: errors.array(),
                });
            }
            download.findOne({userId: req.user._id, movieTitle: req.body.movieTitle}).then((doc)=>{
                if (!doc) {
                    let downloadReq = new download({
                        userId: req.user._id,
                        movieTitle: req.body.movieTitle,
                        imdbRate: req.body.imdbRate
                    });
                    downloadReq.save(err => {
                        if (err) {
                            res.sendStatus(501);
                            console.log(err);
                        }
                        else {
                            res.sendStatus(200);
                        }
                    });
                }
                else {
                    res.sendStatus(200);
                }
            }).catch((err)=>{
                res.sendStatus(501);
                console.log(err);
            })

        } catch (err) {
            res.sendStatus(501);
        }
    });
module.exports = router;
