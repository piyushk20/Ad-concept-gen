import React from 'react';

interface HooksAndCtaDisplayProps {
  hooks: string[];
  ctas: string[];
}

const HooksAndCtaDisplay: React.FC<HooksAndCtaDisplayProps> = ({ hooks, ctas }) => {
  return (
    <div className="bg-gray-800 rounded-xl shadow-lg p-6 space-y-6">
      <h3 className="text-center text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-teal-500">
        Your Hooks & CTAs
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Hooks Section */}
        <div>
          <h4 className="font-semibold text-lg text-white mb-3">⚡️ Punchy Hooks</h4>
          <ul className="space-y-3">
            {hooks.map((hook, index) => (
              <li key={`hook-${index}`} className="bg-gray-700/50 p-3 rounded-md">
                <p className="text-gray-300 italic">"{hook}"</p>
              </li>
            ))}
          </ul>
        </div>
        
        {/* CTAs Section */}
        <div>
          <h4 className="font-semibold text-lg text-white mb-3">🎯 High-Impact CTAs</h4>
          <ul className="space-y-3">
            {ctas.map((cta, index) => (
              <li key={`cta-${index}`} className="bg-gray-700/50 p-3 rounded-md">
                <p className="text-gray-300 font-medium">{cta}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default HooksAndCtaDisplay;
