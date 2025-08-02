const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const { body, validationResult } = require("express-validator");
const { authenticateToken } = require("../database/jwt_token_fucntions");
const { UserModel: User } = require("../database/schemes/user");
const { pushModel: najva } = require("../database/schemes/push");

router.post('/web',
    authenticateToken,
    body('subscription').not().isEmpty(),
    async (req, res, next) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    errors: errors.array(),
                });
            }
            najva.findOne({subscription: req.body.subscription}).then((doc)=>{
                if (!doc) {
                    let najvaToken = new najva({
                        userId: req.user._id,
                        subscription: req.body.subscription,
                        type: 'website'
                    });
                    if (req.body.subscription == null || req.body.subscription == 'null' || req.body.subscription.length < 7) {
                        res.sendStatus(400)
                    }
                    else {
                        najvaToken.save(err => {
                            if (err) {
                                res.sendStatus(501);
                            }
                            else {
                                res.sendStatus(200);
                            }
                        });
                    }
                }
                else {
                    res.sendStatus(200);
                }
            }).catch((err)=>{
                res.sendStatus(501);
            })
        } catch (err) {
            res.sendStatus(501);
        }
    });
router.post('/app',
    authenticateToken,
    body('subscription').not().isEmpty(),
    async (req, res, next) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    errors: errors.array(),
                });
            }
            najva.findOne({subscription: req.body.subscription}).then((doc)=>{
                if (!doc) {
                    let najvaToken = new najva({
                        userId: req.user._id,
                        subscription: req.body.subscription,
                        type: 'application'
                    });
                    if (req.body.subscription == null || req.body.subscription == 'null' || req.body.subscription.length < 7) {
                        res.sendStatus(400)
                    }
                    else {
                        najvaToken.save(err => {
                            if (err) {
                                res.sendStatus(501);
                            }
                            else {
                                res.sendStatus(200);
                            }
                        });
                    }
                }
                else {
                    res.sendStatus(200);
                }
            }).catch((err)=>{
                res.sendStatus(501);
            })
        } catch (err) {
            res.sendStatus(501);
        }
    });
module.exports = router;
