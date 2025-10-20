
"use client";
// pages/dashboard.tsx or a component
import { useUser, useAuth } from "@clerk/nextjs";
import React from 'react';

export default function Dashboard() {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [gigs, setGigs] = React.useState([]);

  React.useEffect(() => {
    const fetchGigs = async () => {
      const token = await getToken({ template: "default" }); // Clerk JWT
      const res = await fetch(`http://localhost:8000/core/freelancer/gigs/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setGigs(data);
      } else {
        console.error("Failed to fetch gigs");
      }
    };
    
    fetchGigs();

    
  }, [getToken]);

  return (
    <div>
      <h1 className="text-xl font-bold">My Gigs</h1>
      <ul>
        {gigs.map((gig) => (
          <li key={gig.id}>
            <h2>{gig.title}</h2>
            <p>{gig.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
