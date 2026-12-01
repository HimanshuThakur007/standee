import React, { useState } from 'react';
import { PairingOverlay } from './components/PairingOverlay.js';
import { PlayerEngine } from './components/PlayerEngine.js';

export const App: React.FC = () => {
  const [pairedDeviceId, setPairedDeviceId] = useState<string | null>(() => {
    return localStorage.getItem('standee_remember_device_id') || null;
  });

  const handleUnpair = () => {
    localStorage.removeItem('standee_remember_device_id');
    localStorage.removeItem('standee_remember_pairing_code');
    setPairedDeviceId(null);
  };

  return (
    <div className="w-screen h-screen bg-black overflow-hidden select-none">
      {!pairedDeviceId ? (
        <PairingOverlay onPairSuccess={(id) => setPairedDeviceId(id)} />
      ) : (
        <PlayerEngine deviceId={pairedDeviceId} onUnpair={handleUnpair} />
      )}
    </div>
  );
};
