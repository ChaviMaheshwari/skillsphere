import React from 'react';
import heroImg from '../../assets/images/skillSphere.png';

export const HeroIllustration: React.FC = () => {
  return (
    <div className="relative w-full max-w-lg mx-auto flex items-center justify-center py-2">
      {/* Background Glowing Aura */}
      <div className="absolute w-80 h-80 bg-purple-600/25 rounded-full blur-3xl -z-10 animate-pulse" />

      {/* Hero 3D Illustration Image */}
      <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-purple-500/20 group">
        <img
          src={heroImg}
          alt="SkillSphere 3D Freelancers"
          referrerPolicy="no-referrer"
          className="w-full h-auto object-cover rounded-3xl transform group-hover:scale-102 transition-transform duration-500"
        />
      </div>
    </div>
  );
};

