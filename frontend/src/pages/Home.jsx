import React from 'react';
import { Link } from 'react-router-dom';
const Home = () => {
    return (
        <div className="home">
            <h1>Welcome to Shoppy</h1>
            <p>Your one-stop shop for all your needs!</p>
            <Link to="/shop" className="btn">
                Shop Now
            </Link>
        </div>
    );
};

export default Home;