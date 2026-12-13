# SkillSphere – MERN Freelance Marketplace

SkillSphere is a full-stack freelance marketplace platform that connects clients with freelancers. Clients can post projects, receive proposals, manage contracts and milestones, while freelancers can discover opportunities, submit proposals, and communicate with clients.

## Live Demo

- **Frontend:** https://skillsphere-umber-xi.vercel.app/
- **Backend:** https://skillsphere-backend-qs6q.onrender.com
- **GitHub Repository:** https://github.com/ChaviMaheshwari/skillsphere

## Technologies Used

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS
- Socket.IO Client
- Recharts

### Backend
- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- Socket.IO
- JSON Web Token (JWT)
- bcryptjs

### Deployment
- Vercel – Frontend hosting
- Render – Backend hosting
- MongoDB Atlas – Database

## Main Features

### Authentication and Authorization
- User registration and login.
- Google authentication.
- JWT-based authentication.
- Password hashing.
- Role-based access for clients, freelancers, and administrators.

### Client Features
- Post and manage jobs.
- View freelancer proposals.
- Manage contracts and milestones.
- Track project progress.

### Freelancer Features
- Browse available jobs.
- Submit proposals.
- Manage contracts.
- Track assigned milestones and submissions.

### Communication
- Real-time chat using Socket.IO.
- Notifications for important activities.
- Call signaling functionality (under development).

### Admin Features
- Admin dashboard.
- User and platform management.
- Platform activity monitoring.
- Administrative analytics and management tools.

### Additional Features
- Payment workflow and payment status management.
- AI-assisted functionality.
- Project progress tracking.

**Payment limitation:** Payment processing, refunds, and payouts are not fully verified as real gateway transactions. Do not treat payment records as proof that money has been transferred.

## Project Structure

```text
skillsphere/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
│   ├── .env.example
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── server.ts
│   ├── .env.example
│   └── package.json
│
├── .env.example
├── package.json
└── README.md
```

## Installation and Setup

### Prerequisites
- Node.js (LTS version)
- npm
- MongoDB Atlas account
- Git

### 1. Clone the repository

```bash
git clone https://github.com/ChaviMaheshwari/skillsphere.git
cd skillsphere
```

### 2. Install dependencies

Install root dependencies:

```bash
npm install
```

Install frontend dependencies:

```bash
npm --prefix client install
```

Install backend dependencies:

```bash
npm --prefix server install
```

### 3. Configure environment variables

Create local environment files using the provided templates.

For the backend, copy:

`server/.env.example` to `server/.env`

For the frontend, copy:

`client/.env.example` to `client/.env`

Configure the backend environment variables:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
GOOGLE_CLIENT_ID=your_google_client_id
GEMINI_API_KEY=your_gemini_api_key
```

Configure the frontend environment variables:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

Add optional provider credentials only when using the corresponding integrations.

Never commit actual `.env` files or expose backend secrets in frontend variables.

### 4. Run the application

Open two separate terminals from the project root.

**Terminal 1 – Start the backend:**

```bash
npm run dev:server
```

The backend runs on:

`http://localhost:5000`

**Terminal 2 – Start the frontend:**

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser (typically `http://localhost:3000`).

### 5. Build and check the application

Build both frontend and backend:

```bash
npm run build
```

Build only the frontend:

```bash
npm run build:client
```

Build only the backend:

```bash
npm run build:server
```

Run TypeScript checks:

```bash
npm run lint
```

Start the production backend after building:

```bash
npm start
```

## Production Deployment

- Frontend is deployed on Vercel.
- Backend is deployed on Render.
- MongoDB Atlas is used for cloud database hosting.

Configure the production environment variables in the respective hosting dashboards.

Frontend production variables:
- `VITE_API_URL`
- `VITE_SOCKET_URL`
- `VITE_GOOGLE_CLIENT_ID`

Backend production variables:
- `MONGODB_URI`
- `JWT_SECRET`
- `GOOGLE_CLIENT_ID`
- `GEMINI_API_KEY`
- Other required provider credentials.

## Security

- Passwords are hashed before storage.
- Protected API routes use JWT authentication.
- Role-based authorization restricts administrative operations.
- Google ID tokens are verified on the backend.
- Sensitive configuration values are stored in environment variables.
- Public registration does not allow users to register as administrators.

## Future Improvements

- Complete and thoroughly test real-time audio/video calling.
- Complete and verify payment gateway integration.
- Expand automated testing.
- Improve error handling and monitoring.
- Add further marketplace and analytics features.

## Author

**Chavi Maheshwari**

GitHub: https://github.com/ChaviMaheshwari
