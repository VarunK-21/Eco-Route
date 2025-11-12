 # 🌱 Eco-Route

**Plan Smart. Travel Green. Save the Planet.**

Eco-Route is an intelligent route planning application that helps you make environmentally conscious travel decisions. Compare CO₂ emissions, travel time, and cost across multiple transportation modes including walking, cycling, public transport, and private vehicles.

[![GitHub](https://img.shields.io/badge/GitHub-VarunK--21-blue)](https://github.com/VarunK-21/Eco-Route)
[![License](https://img.shields.io/badge/License-ISC-green.svg)](LICENSE)

## ✨ Key Features

- 🚗 **Multi-Modal Comparison** - Compare walking, cycling, bus, metro, car, and bike routes
- 🌍 **Real-Time CO₂ Calculation** - Accurate emissions based on vehicle specs and fuel type
- 💰 **Smart Cost Estimation** - Location-based fuel prices and public transport rates
- 🤖 **AI Vehicle Recognition** - Automatic vehicle spec detection (100+ Indian vehicles)
- 🗺️ **Interactive Maps** - Google Maps with route visualization and turn-by-turn directions
- 📊 **Travel Dashboard** - Track journeys and carbon savings over time
- 🎨 **Dark/Light Theme** - Beautiful theme toggle with persistent preferences

## 🛠️ Tech Stack

**Frontend:** React 18 • TypeScript • Tailwind CSS • React Router v7 • Google Maps API • Supabase  
**Backend:** Node.js • Express.js • TypeScript • Google Maps APIs • Google Gemini AI

## 🚀 Quick Start

### Prerequisites

- Node.js (v16+) - [Download](https://nodejs.org/)
- Google Cloud Account (for Maps API)
- Supabase Account (free tier) - [Sign up](https://supabase.com/)

### Installation

**Windows (PowerShell):**
```powershell
# Clone the repository
git clone https://github.com/VarunK-21/Eco-Route.git
cd Eco-Route

# Install client dependencies
   cd client
   npm install
cd ..

# Install server dependencies
cd server
   npm install
cd ..
```

**Mac/Linux (Bash):**
```bash
# Clone the repository
git clone https://github.com/VarunK-21/Eco-Route.git
cd Eco-Route

# Install client dependencies
cd client && npm install && cd ..

# Install server dependencies
cd server && npm install && cd ..
```

### Configuration

1. **Supabase Setup**
   - Create a project on [Supabase](https://supabase.com/)
   - Run `supabase_schema.sql` in SQL Editor
   - Get your project URL and anon key from Settings → API

2. **Environment Variables**

   **Client (`client/.env`):**
```env
REACT_APP_GOOGLE_MAPS_API_KEY=your-google-maps-api-key-here
REACT_APP_SUPABASE_URL=your-supabase-project-url
REACT_APP_SUPABASE_ANON_KEY=your-supabase-anon-key
REACT_APP_API_BASE_URL=http://localhost:5000
```

   **Server (`server/.env`):**
```env
PORT=5000
GOOGLE_MAPS_API_KEY=your-google-maps-api-key-here
GEMINI_API_KEY=your-gemini-api-key-here
FRONTEND_URL=http://localhost:3000
```

3. **API Keys Setup**
   - **Google Maps:** [Console](https://console.cloud.google.com/) → Enable Maps JavaScript API, Directions API, Geocoding API, Places API
   - **Google Gemini:** [AI Studio](https://makersuite.google.com/app/apikey) (optional, for enhanced fuel prices)
   - **Supabase:** Get URL and anon key from project settings

### Running the Application

**Windows (PowerShell):**
```powershell
# Terminal 1 - Start backend server
   cd server
npm start

# Terminal 2 - Start frontend client
   cd client
   npm start
   ```

**Mac/Linux (Bash):**
   ```bash
# Terminal 1 - Start backend server
cd server && npm start

# Terminal 2 - Start frontend client
cd client && npm start
```

The app will be available at:
- **Frontend:** http://localhost:3000
- **Backend:** http://localhost:5000

## 📁 Project Structure

```
Eco-Route/
├── client/              # React frontend
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/      # Page components
│   │   └── utils/      # Utilities (API, Supabase, Maps)
│   └── package.json
├── server/              # Express backend
│   ├── src/
│   │   └── index.ts    # Main server file
│   └── package.json
├── supabase_schema.sql  # Database schema
└── README.md
```

## 🌐 Deployment

### Frontend (Vercel)
1. Push code to GitHub
2. Import project in [Vercel](https://vercel.com/)
3. Set root directory to `client`
4. Add environment variables
5. Deploy!

### Backend (Railway/Render)
1. Connect GitHub repository
2. Set build command: `npm install && npm run build`
3. Set start command: `npm start`
4. Add environment variables
5. Deploy!

## 🐛 Troubleshooting

- **Maps not loading?** Check Google Maps API key and ensure APIs are enabled
- **Database errors?** Run `supabase_schema.sql` in Supabase SQL Editor
- **CORS errors?** Verify `FRONTEND_URL` in backend `.env` matches your frontend URL

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the ISC License.

## 💚 Mission

Eco-Route empowers users to make environmentally conscious travel decisions while providing accurate, real-time information about their journeys. By combining smart technology with eco-friendly principles, we're building a sustainable future, one route at a time.

---

*Built with ❤️ for a sustainable tomorrow*
