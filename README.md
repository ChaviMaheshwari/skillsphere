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

### Additional Features
- Payment workflow and payment status management.
- AI-assisted functionality.
- Project progress tracking.

**Note:** Payment processing and payout functionality depend on the configured payment gateway and should not be considered production-verified.

## Project Structure

```text
skillsphere/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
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
│   └── package.json
│
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/ChaviMaheshwari/skillsphere.git
cd skillsphere
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file in the server directory and configure the required environment variables:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
GOOGLE_CLIENT_ID=your_google_client_id
GEMINI_API_KEY=your_gemini_api_key
```

Add other provider credentials only if you use those integrations.

### 3. Set up the frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env` file inside the client directory:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

### 4. Run the application

Start the backend using its development script:

```bash
cd server
npm run dev
```

Start the frontend in another terminal:

```bash
cd client
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Production Deployment

- Frontend is deployed on Vercel.
- Backend is deployed on Render.
- MongoDB Atlas is used for cloud database hosting.

Configure production environment variables in the respective hosting dashboards. Never commit `.env` files, credentials, or private API keys.

## Security

- Passwords are hashed before storage.
- Protected API routes use JWT authentication.
- Role-based authorization restricts administrative operations.
- Google ID tokens are verified on the backend.
- Sensitive configuration values are stored in environment variables.

## Future Improvements

- Complete and thoroughly test real-time audio/video calling.
- Complete and verify payment gateway integration.
- Expand automated testing.
- Improve error handling and monitoring.
- Add further marketplace and analytics features.

## Author

**Chavi Maheshwari**

GitHub: https://github.com/ChaviMaheshwari
