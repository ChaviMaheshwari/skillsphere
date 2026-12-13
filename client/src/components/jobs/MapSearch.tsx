import React, { useState } from 'react';
import { MapPin, Search, Navigation, UserCheck } from 'lucide-react';

export const MapSearch: React.FC = () => {
  const [selectedRadius, setSelectedRadius] = useState(10);
  const [locationQuery, setLocationQuery] = useState('Jaipur, Rajasthan');

  const nearbyFreelancers = [
    { name: 'Rahul Sharma', title: 'Full Stack MERN Developer', distance: '2 km away', lat: '26.9124', lng: '75.7873', rating: 5.0 },
    { name: 'Neha Verma', title: 'UI/UX Visual Designer', distance: '4 km away', lat: '26.8900', lng: '75.8000', rating: 4.8 },
    { name: 'Arjun Mehta', title: 'WordPress & PHP Specialist', distance: '3 km away', lat: '26.9200', lng: '75.7700', rating: 5.0 },
  ];

  return (
    <div className="bg-[#120e38]/80 border border-purple-500/30 rounded-2xl p-6 shadow-2xl text-white space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Navigation className="w-5 h-5 text-purple-400" />
          <h3 className="text-sm font-bold">Google Maps Hyperlocal Search</h3>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-purple-950 text-purple-300 border border-purple-800/40">
          Radius: {selectedRadius} km
        </span>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <MapPin className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
          <input
            type="text"
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-purple-950/60 border border-purple-800/40 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500"
          />
        </div>
        <button className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1">
          <Search className="w-3.5 h-3.5" /> Locate
        </button>
      </div>

      {/* Map Radar Representation */}
      <div className="relative w-full h-48 bg-purple-950/90 rounded-xl border border-purple-800/40 overflow-hidden flex items-center justify-center">
        {/* Radar concentric rings */}
        <div className="absolute w-40 h-40 border border-purple-500/20 rounded-full animate-ping" />
        <div className="absolute w-28 h-28 border border-indigo-500/30 rounded-full" />
        <div className="absolute w-16 h-16 border border-fuchsia-500/40 rounded-full" />

        {/* Center pin */}
        <div className="absolute z-10 p-2 bg-purple-600 rounded-full text-white shadow-lg animate-bounce">
          <MapPin className="w-4 h-4" />
        </div>

        {/* Nearby Freelancer Pins */}
        <div className="absolute top-8 left-16 bg-purple-900/90 border border-purple-400 px-2 py-1 rounded-lg text-[10px] text-white flex items-center gap-1 shadow-md">
          <UserCheck className="w-3 h-3 text-emerald-400" /> Rahul (2km)
        </div>
        <div className="absolute bottom-6 right-12 bg-purple-900/90 border border-purple-400 px-2 py-1 rounded-lg text-[10px] text-white flex items-center gap-1 shadow-md">
          <UserCheck className="w-3 h-3 text-emerald-400" /> Neha (4km)
        </div>
      </div>

      {/* Freelancer List near location */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-gray-300">Verified Freelancers Near You:</div>
        {nearbyFreelancers.map((f, i) => (
          <div key={i} className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-900/40 flex items-center justify-between text-xs">
            <div>
              <div className="font-semibold text-white">{f.name}</div>
              <div className="text-[10px] text-purple-300">{f.title} • <span className="text-emerald-400">{f.distance}</span></div>
            </div>
            <span className="text-yellow-400 font-bold text-xs">★ {f.rating}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
