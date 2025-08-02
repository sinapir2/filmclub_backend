const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const {
  body,
  param,
  oneOf,
  check,
  validationResult,
  query,
} = require("express-validator");
const axios = require('axios');
router.get("/single", query("imdbID").not().isEmpty().matches(/^tt[0-9]{7,8}$/)
  .withMessage("Ilegall imdb id"), (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }
      axios.get(`https://api.themoviedb.org/3/find/${req.query.imdbID}?api_key=e7315115ab850a2d868d24e34defade3&language=en-US&external_source=imdb_id`)
        .then(response => {
          if (response.data.movie_results.length > 0) {
            res.send(response.data.movie_results[0])
          }
          else if (response.data.person_results.length > 0) {
            res.send(response.data.person_results)
          }
          else if (response.data.tv_results.length > 0) {
            res.send(response.data.tv_results)
          }
          else if (response.data.tv_episode_results.length > 0) {
            res.send(response.data.tv_episode_results)
          }
          else if (response.data.tv_season_results.length > 0) {
            res.send(response.data.tv_season_results)
          }
        })
        .catch(error => {
          res.sendStatus(500);
          console.log(error)
        });
    } catch (err) {
      res.sendStatus(501);
    }
  });

router.get("/search", query("searchTerm").not().isEmpty(), (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array(),
      });
    }
    const options = {
      method: 'GET',
      url: 'https://movie-database-imdb-alternative.p.rapidapi.com/',
      params: { s: req.query.searchTerm, page: '1', r: 'json' },
      headers: {
        'x-rapidapi-key': '07d4222829msh2db099889764fd6p1beff3jsnb7665bd78e51',
        'x-rapidapi-host': 'movie-database-imdb-alternative.p.rapidapi.com'
      }
    };

    axios.request(options).then((response) => {
      res.send(response.data)
    }).catch(function (error) {
      res.send(error)
    });
  } catch (err) {
    res.sendStatus(501);
  }
});

module.exports = router;
