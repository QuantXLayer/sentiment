<<<<<<< HEAD
## Sentiment Dashboard

A full‑stack sentiment analytics dashboard built with a Node/Express + MongoDB backend and a React + Chart.js frontend. It ingests Amazon review CSVs and exposes analytics endpoints consumed by the UI.

### Prerequisites
- Node.js (LTS) and npm
- MongoDB instance (local or cloud) and a connection string

### Project Structure
```
D:\sentiment
  backend/           # Express API, MongoDB models, CSV seeding/import
  frontend/          # React app (React Router, Chart.js)
  rawdata/           # CSVs used for seeding (processed on first backend start)
  README.md
```

### Quick Start
1) Backend (API on port 5000)
```powershell
cd D:\sentiment\backend
npm install
Set-Content -Path .env -Value 'MONGO_URI=your-mongodb-connection-string'
npm run dev   # or: npm start
```
You should see: "MongoDB connected" and "Server running on port 5000". First run may take time to seed data from `rawdata`.

2) Frontend (React app on port 3000)
```powershell
cd D:\sentiment\frontend
npm install
npm start
```
Open http://localhost:3000

### Environment
Create `backend/.env` with:
```
MONGO_URI=your-mongodb-connection-string
```

### Key Scripts
- Backend: `npm run dev` (nodemon), `npm start` (node)
- Frontend: `npm start`, `npm run build`, `npm test`

### Verifying the Setup
- Check backend health by calling an analytics endpoint:
```powershell
curl http://localhost:5000/api/analytics/amazon_sentiment_overview
```
- Load the frontend at http://localhost:3000 and navigate via the sidebar.

### API Endpoints (selected)
- Analytics (Amazon reviews):
  - `GET /api/analytics/amazon_sentiment_overview`
  - `GET /api/analytics/total_amazon_reviews`
  - `GET /api/analytics/amazon_sentiment_over_time`
  - `GET /api/analytics/sentiment_trend_by_keyword?keyword=...`
  - `GET /api/analytics/top_bottom_products?keyword=...`
  - `GET /api/analytics/user_sentiment_profiles`
  - `GET /api/analytics/sentiment_by_brand`
- Reviews and misc:
  - `GET /api/amazon-reviews?search=...`
  - `POST /api/import-amazon-reviews` with body `{ "filename": "Datafiniti_Amazon_Consumer_Reviews_of_Amazon_Products_May19.csv" }`
  - `POST /api/submit_feedback` with body `{ "text": "your feedback" }`

### Troubleshooting
- Backend cannot connect to MongoDB: verify `MONGO_URI` in `backend/.env`.
- First start is slow: seeding parses large CSVs in `rawdata/`.
- CORS: backend enables CORS; default frontend origin is http://localhost:3000.
- Port conflicts: change `PORT` in `backend/server.js` or stop the conflicting service.

### Development Tips
- Start both apps in separate terminals for live reload:
  - Backend: `cd backend && npm run dev`
  - Frontend: `cd frontend && npm start`

### License
MIT (or update as appropriate)


=======
# Sentiment-Dashboard
Sentiment Dashboard is a full-stack web app using React, Node.js, Express, and MongoDB to visualize customer sentiment from Amazon reviews and live inputs. It analyzes data into Positive, Neutral, or Negative using heuristics, offers charts via Chart.js, and provides APIs for sentiment trends, analytics, and user insights.
>>>>>>> f9003dab951a6f0344bbf0f7f69303903b5b95ae
