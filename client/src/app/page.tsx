'use client';

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Battery, BatteryCharging, Clock, CheckCircle2 } from 'lucide-react';

interface PortData {
  port: number;
  status: 'occupied' | 'vacant';
  estimated_release: string | null;
  is_update: boolean;
}

const SOCKET_URL = 'http://localhost:5001';

export default function Home() {
  const [ports, setPorts] = useState<Record<number, PortData>>({
    1: { port: 1, status: 'vacant', estimated_release: null, is_update: false },
    2: { port: 2, status: 'vacant', estimated_release: null, is_update: false },
    3: { port: 3, status: 'vacant', estimated_release: null, is_update: false },
    4: { port: 4, status: 'vacant', estimated_release: null, is_update: false },
  });

  useEffect(() => {
    const socket = io(SOCKET_URL);

    socket.on('port_update', (data: PortData) => {
      setPorts((prev) => ({
        ...prev,
        [data.port]: data,
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <main className="min-h-screen bg-slate-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
            WhatsApp Port Tracker
          </h1>
          <p className="text-slate-400">Şarj İstasyonu Anlık Doluluk Durumu</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((portNum) => {
            const port = ports[portNum];
            const isOccupied = port.status === 'occupied';

            return (
              <div
                key={portNum}
                className={`relative overflow-hidden rounded-2xl border p-6 transition-all duration-500 ${
                  isOccupied
                    ? 'border-amber-500/50 bg-amber-500/5'
                    : 'border-emerald-500/50 bg-emerald-500/5'
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h2 className="text-2xl font-semibold mb-1">Port #{portNum}</h2>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        isOccupied
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-emerald-500/20 text-emerald-400'
                      }`}
                    >
                      {isOccupied ? 'DOLU' : 'BOŞ'}
                    </span>
                  </div>
                  {isOccupied ? (
                    <BatteryCharging className="w-8 h-8 text-amber-400 animate-pulse" />
                  ) : (
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center text-slate-400">
                    <Clock className="w-4 h-4 mr-2" />
                    <span className="text-sm">
                      {isOccupied
                        ? `Tahmini Boşalma: ${port.estimated_release || 'Bilinmiyor'}`
                        : 'Kullanıma Hazır'}
                    </span>
                  </div>
                  
                  {isOccupied && (
                    <div className="w-full bg-slate-800 rounded-full h-1.5 mt-4">
                      <div className="bg-amber-500 h-1.5 rounded-full animate-shimmer" style={{ width: '60%' }}></div>
                    </div>
                  )}
                </div>
                
                {/* Dekoratif Arka Plan İkonu */}
                <Battery className={`absolute -right-4 -bottom-4 w-24 h-24 opacity-5 transform -rotate-12 ${isOccupied ? 'text-amber-500' : 'text-emerald-500'}`} />
              </div>
            );
          })}
        </div>

        <footer className="mt-12 text-center text-sm text-slate-500 border-t border-slate-800 pt-6">
          WhatsApp grubundan gelen veriler anlık olarak işlenmektedir.
        </footer>
      </div>
    </main>
  );
}
