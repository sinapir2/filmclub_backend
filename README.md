# Social Media Backend - Movie & Series Review Platform

A Node.js/Express backend API for a social media platform focused on movie and series reviews, discussions, and recommendations.

## Features

### User Management

- User registration and authentication with JWT tokens
- User profiles with avatars, headers, and biographies
- User search functionality
- Role-based access (user/reviewer)
- Follow/unfollow system

### Posts & Reviews

- Create movie/series review posts with IMDb integration
- Upload poster images (automatically converted to WebP format)
- Rate movies/series with scoring system
- Mark posts as spoilers or critic reviews
- Post pagination and filtering

### Social Features

- Like/unlike posts
- Comment system with nested replies
- User notifications
- Follow other users
- User activity feeds

### Content Management

- Watchlist functionality
- Box office data integration
- Download request system
- Content reporting and moderation
- Analytics and insights

### Additional Features

- Push notifications
- Rate limiting and throttling
- Image optimization with Sharp
- File upload handling with Multer
- CORS and security middleware
- Compression for better performance

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcrypt
- **Image Processing**: Sharp
- **File Uploads**: Multer
- **Validation**: express-validator
- **Security**: Helmet, CORS
- **Other**: Compression, Morgan (logging), dotenv

## Project Structure

```
backend/
├── app.js                 # Main application file
├── package.json          # Dependencies and scripts
├── bin/
│   └── www              # Server startup script
├── database/
│   ├── connection.js    # MongoDB connection
│   ├── jwt_token_fucntions.js # JWT utilities
│   ├── throttle.js      # Rate limiting
│   └── schemes/         # Mongoose schemas
│       ├── user.js
│       ├── post.js
│       ├── comment.js
│       ├── like.js
│       ├── follow.js
│       ├── notification.js
│       └── ...
├── routes/              # API route handlers
│   ├── users.js        # User management
│   ├── posts.js        # Post operations
│   ├── watchlist.js    # Watchlist features
│   ├── boxoffice.js    # Box office data
│   ├── Analytics.js    # Analytics endpoints
│   ├── Administratice.js # Admin functions
│   ├── reports.js      # Content reporting
│   ├── push.js         # Push notifications
│   ├── download.js     # Download requests
│   └── imdb.js         # IMDb integration
├── middlewares/
│   ├── CacheControl.js # Cache headers
│   └── CreateRateLimiter.js # Rate limiting
├── public/
│   └── images/         # Static image files
│       ├── avatars/
│       ├── headers/
│       └── posts/
├── uploads/            # Temporary upload directory
└── utils/
    └── utils.js        # Utility functions
```

## Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment Setup**
   Create a `.env` file in the root directory:

   ```env
   # Database
   DB_CONNECTION_URL=mongodb://localhost:27017/socialmedia

   # JWT Secret
   JWT_SECRET=your_jwt_secret_key

   # Server Configuration
   PORT=7000

   # Other configurations as needed
   ```

4. **Database Setup**

   - Install and start MongoDB
   - Update the database connection URL in `database/connection.js`

5. **Start the server**

   ```bash
   npm start
   ```

   The server will start on port 7000 by default.

## API Endpoints

### Authentication

- `POST /users` - User registration
- `GET /users/me` - Get current user info
- `POST /users/searchUsers` - Search users by username

### Posts

- `POST /posts` - Create a new post/review
- `GET /posts` - Get posts with pagination
- `POST /posts/like` - Like/unlike a post
- `POST /posts/comment` - Add comment to post

### Social Features

- `POST /users/follow` - Follow/unfollow users
- `GET /users/followers` - Get user followers
- `GET /users/following` - Get users being followed

### Watchlist

- `POST /watchlist` - Add to watchlist
- `GET /watchlist` - Get user's watchlist
- `DELETE /watchlist` - Remove from watchlist

### Admin & Analytics

- `GET /analytics` - Get platform analytics
- `POST /reports` - Report content
- `GET /administrator` - Admin panel endpoints

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt for secure password storage
- **Input Validation**: express-validator for request validation
- **Rate Limiting**: Prevents spam and abuse
- **CORS**: Cross-origin resource sharing configuration
- **Helmet**: Security headers middleware
- **File Type Validation**: MIME type checking for uploads

## Image Handling

- Automatic image optimization using Sharp
- Conversion to WebP format for better compression
- File size limits and validation
- Organized storage in public directories

## Development

### Running in Development Mode

```bash
npm run dev  # If nodemon script is configured
```

### Code Structure Guidelines

- Follow RESTful API conventions
- Use middleware for common functionality
- Implement proper error handling
- Add input validation for all endpoints
- Use async/await for database operations

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is private and proprietary.

## Support

For support and questions, please contact the development team.
