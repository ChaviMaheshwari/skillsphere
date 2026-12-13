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

### 1. Authentication and Authorization
- User registration and login.
- Google authentication.
- JWT-based authentication.
- Password hashing using bcryptjs.
- Role-based access for clients, freelancers, and administrators.

### 2. Client Features
- Post and manage jobs.
- View freelancer proposals.
- Manage contracts and milestones.
- Track project progress.
- Manage project submissions.

### 3. Freelancer Features
- Browse available jobs.
- Submit proposals.
- Manage contracts.
- Track assigned milestones and submissions.
- Communicate with clients.

### 4. Communication
- Real-time chat using Socket.IO.
- Notifications for important activities.
- Call signaling functionality (under development).

### 5. Admin Features
- Admin dashboard.
- User and platform management.
- Platform activity monitoring.
- Administrative analytics and management tools.

### 6. Additional Features
- Payment workflow and payment status management.
- AI-assisted functionality.
- Project progress tracking.
- Milestone and submission management.

**Payment limitation:** Payment processing, refunds, and payouts are not fully verified as real gateway transactions. Payment records should not be treated as proof that money has been transferred.

## Application Architecture

SkillSphere follows a client-server architecture using the MERN stack.

### 1. Frontend Layer
- Developed using React and TypeScript.
- Uses reusable components and context providers for application-wide state management.
- Provides separate interfaces for clients, freelancers, and administrators.
- Communicates with the backend through HTTP API requests.
- Uses Socket.IO Client for real-time communication.

### 2. Backend Layer
- Built using Node.js and Express.js.
- Provides REST API endpoints for authentication, jobs, proposals, contracts, milestones, payments, chat, and notifications.
- Uses controllers to handle application logic.
- Uses middleware for authentication and authorization.
- Integrates Socket.IO for real-time communication.

### 3. Database Layer
- MongoDB Atlas stores application data.
- Mongoose manages database models and interactions.
- Stores information related to users, jobs, proposals, contracts, messages, payments, and notifications.

### Architecture Diagram

```text
                 Users
                   |
                   v
            React Frontend
             (React + TS)
                   |
          HTTP API / Socket.IO
                   |
                   v
            Express Backend
             (Node.js)
                   |
          -------------------
          |         |       |
        Routes  Middleware Controllers
          |         |       |
          -------------------
                   |
                   v
              Mongoose
                   |
                   v
              MongoDB Atlas
                   |
                   v
            Application Data
```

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

### Step 1: Clone the Repository

```bash
git clone https://github.com/ChaviMaheshwari/skillsphere.git
cd skillsphere
```

### Step 2: Install Dependencies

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

### Step 3: Configure Environment Variables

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

**Important:** Never commit actual `.env` files or expose backend secrets in frontend variables.

### Step 4: Run the Application

Open two separate terminals from the project root.

**Terminal 1 – Start the Backend**

```bash
npm run dev:server
```

The backend runs on:

`http://localhost:5000`

**Terminal 2 – Start the Frontend**

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser (typically `http://localhost:3000`).

### Step 5: Build and Check the Application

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

## Screenshots and Demonstration

The application is deployed and available through the following live demo:

**Live Application:** https://skillsphere-umber-xi.vercel.app/

The live application demonstrates the main functionality of SkillSphere, including:

- User authentication.
- Client and freelancer dashboards.
- Job posting and proposal management.
- Contract and milestone management.
- Project progress tracking.
- Chat and notification functionality.
- Administrative dashboard.

## AI Development Experience – Code0

Code0, the VS Code AI development extension provided by Frigga Cloud, was used as part of the development workflow to assist with understanding the existing codebase, identifying issues, improving implementation, and debugging.

AI assistance was used as a development aid rather than a replacement for understanding the application. Suggested changes were reviewed and validated through available build checks and application testing.

### Specific Tasks Performed with Code0-Assisted Development

#### 1. Project Architecture Analysis
- Reviewed the existing MERN project structure.
- Analyzed frontend and backend communication.
- Identified the responsibilities of React components, Express routes, controllers, and database models.

#### 2. MongoDB and Database Investigation
- Investigated MongoDB persistence and Mongoose schema-related issues.
- Reviewed database configuration and connection handling.
- Analyzed how application data is stored and accessed.

#### 3. Google Authentication Security
- Worked on improving Google OAuth authentication.
- Implemented backend verification of Google ID tokens.
- Reviewed token audience, issuer, expiration, and email verification checks.

#### 4. Login Security Improvements
- Investigated an authentication issue involving Google accounts without passwords.
- Improved email/password login validation so accounts without a password cannot use password-based login.

#### 5. Build and Deployment Debugging
- Investigated TypeScript and production build issues.
- Worked on backend production startup problems.
- Reviewed deployment configuration for the Vercel frontend and Render backend.

### How Code0 Helped During Development

- Reduced time spent investigating unfamiliar code.
- Helped identify potential implementation and configuration issues.
- Assisted with debugging and understanding errors.
- Supported improvements to authentication and deployment.
- Helped analyze existing code before making changes.

**Important:** AI-generated suggestions were not treated as automatically correct. Understanding, reviewing, testing, and validating the implementation remained part of the development process.

## Testing and Validation

The application was manually checked through its deployed environment.

Validation activities included:

- Checking user authentication and Google login.
- Accessing client and freelancer dashboards.
- Checking administrator dashboard access.
- Reviewing application navigation and core marketplace workflows.
- Checking backend deployment and MongoDB Atlas connectivity.
- Performing available build and TypeScript checks.

### Known Limitations

- Audio/video calling is still under development and has not been fully validated.
- Real payment transactions, refunds, and payouts have not been fully verified.
- Automated test coverage can be expanded.

## Production Deployment

The application is deployed using the following services:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas

Configure the production environment variables in the respective hosting dashboards.

### Frontend Production Variables
- `VITE_API_URL`
- `VITE_SOCKET_URL`
- `VITE_GOOGLE_CLIENT_ID`

### Backend Production Variables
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
