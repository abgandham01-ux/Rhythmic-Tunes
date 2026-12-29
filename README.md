# Rhythmic Tunes – Music Streaming Web Application

Rhythmic Tunes is a full-stack music streaming application designed to provide users with a seamless music listening experience. It integrates music discovery, user authentication, song management, and personalized playlists through an interactive web interface.

## Features

- **User Authentication:** User registration and login with JWT authentication.
- **Music Streaming:** Explore and access music through integrated music services.
- **Playlist Management:** Create and manage personalized music playlists.
- **Song Management:** Browse and organize available songs.
- **Music Discovery:** Discover songs using iTunes API integration.
- **Responsive Interface:** User-friendly frontend built with React.

## Tech Stack

**Frontend**
- React.js
- JavaScript
- HTML5
- CSS3
- Axios

**Backend**
- Node.js
- Express.js
- REST APIs
- JWT Authentication

**Database**
- MongoDB
- Mongoose

**External API**
- iTunes API

## Project Structure

```text
Rhythmic-Tunes/
│
├── client/
│   ├── public/
│   ├── src/
│   └── package.json
│
├── server/
│   ├── routes/
│   ├── models/
│   ├── index.js
│   └── package.json
│
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Rhythmic-Tunes
```

### 2. Install Frontend Dependencies

```bash
cd client
npm install
```

### 3. Install Backend Dependencies

```bash
cd server
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the server directory and configure the required variables.

```env
MONGO_URI=your_mongodb_connection_string
```

### 5. Run the Application

Start the backend server:

```bash
cd server
node index.js
```

Start the frontend in a separate terminal:

```bash
cd client
npm start
```

The frontend will be available at:

`http://localhost:3000`

## Security

- Store sensitive credentials in environment variables.
- Do not upload `.env` files to GitHub.
- Keep database connection details private.

## Author

**Abhinav Bharadwaj Gandham**

---

If you find this project useful, consider giving the repository a star.
