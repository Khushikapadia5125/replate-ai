import { useNavigate } from "react-router-dom";
import "./Home.css";

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="home">

      <section className="hero">

        <div className="hero-card">

          <h1>RePlate AI</h1>

          <h3>
            An Intelligent Food Waste Redistribution &
            Analytics Platform
          </h3>

          <p>
            RePlate AI is an AI-powered platform that connects Restaurants,
            NGOs and Volunteers to rescue surplus food before it goes to waste.
            Using Artificial Intelligence, the platform predicts food freshness,
            remaining shelf-life and pickup priority to ensure food reaches the
            right NGO at the right time.
          </p>

          <button onClick={() => navigate("/login")}>
            Login
          </button>

        </div>

      </section>

      <section className="about">

        <h2>About The Project</h2>

        <p>
          Every day thousands of meals are wasted while many people remain
          hungry. RePlate AI bridges this gap by allowing restaurants to list
          surplus food, NGOs to request pickups and volunteers to complete
          deliveries. A CNN model predicts food freshness while a Random Forest
          model calculates pickup priority. An Admin dashboard provides
          real-time analytics of the entire platform.
        </p>

      </section>

      <section className="stack">

        <h2>Technology Stack</h2>

        <div className="cards">

          <div className="card">
            <h3>Frontend</h3>

            <ul>
              <li>React 18 (Vite)</li>
              <li>React Router</li>
              <li>Axios</li>
            </ul>
          </div>

          <div className="card">

            <h3>Backend</h3>

            <ul>
              <li>Node.js</li>
              <li>Express.js</li>
              <li>MongoDB (Mongoose)</li>
              <li>JWT Authentication</li>
            </ul>

          </div>

          <div className="card">

            <h3>AI / ML</h3>

            <ul>
              <li>Django</li>
              <li>Django REST Framework</li>
              <li>TensorFlow / Keras (CNN)</li>
              <li>Random Forest</li>
              <li>Pandas</li>
              <li>NumPy</li>
              <li>PyMongo</li>
            </ul>

          </div>

        </div>

      </section>

    </div>
  );
}