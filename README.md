# Image Classification Web Application

This project implements the requirements from the provided document as a MEAN-style application:

- `frontend/`: Angular dashboard for image upload, result display, and history browsing
- `backend/`: Node.js and Express API for uploads and MongoDB persistence

## Features

- Drag-and-drop or file picker image upload
- Automatic image classification using a pre-trained MobileNet model in the browser
- Top prediction and confidence score display
- Classification history stored in MongoDB
- Responsive dashboard UI

## Tech Stack

- Angular
- Node.js and Express.js
- MongoDB with Mongoose
- TensorFlow.js with MobileNet
- Multer for file uploads

## Project Structure

```text
backend/
  src/
    config/
    controllers/
    middleware/
    models/
    routes/
    services/
  uploads/
frontend/
  src/
    app/
```

## Setup

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Environment variables:

- `PORT`: API port, default `5000`
  Recommended: `5001` if `5000` is already in use on your machine.
- `MONGODB_URI`: MongoDB connection string
- `CLIENT_URL`: Angular app URL for CORS

### 2. Frontend

```bash
cd frontend
npm install
npm start
```

The frontend expects the backend at `http://localhost:5001`.

## API

- `GET /api/health`: server health check
- `GET /api/classifications`: fetch recent classification history
- `POST /api/classifications`: upload an image with form field `image`

## Notes

- The backend stores uploaded images in `backend/uploads/`.
- The MobileNet model is loaded in the Angular app, so the backend no longer needs native TensorFlow bindings.
- If you want authentication or analytics later, the schema is ready to extend with user-related fields.
