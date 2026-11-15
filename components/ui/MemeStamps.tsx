"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRetroAudio } from "@/hooks/useRetroAudio";

interface StampTemplate {
  name: string;
  color: string;
  price: string;
  country: string;
  grid: string[];
  palette: Record<string, string>;
}

const STAMPS: StampTemplate[] = [
  {
    name: "dog",
    color: "#7dd3fc", // sky blue
    price: "8¢",
    country: "DOGE",
    grid: [
      "000111000111000",
      "001222101222100",
      "012222212222210",
      "122112222211221",
      "121331222133121",
      "121111222111121",
      "012222222222210",
      "001222111222100",
      "000121333121000",
      "000013111310000",
      "000013343310000",
      "000001333100000",
      "000000111000000"
    ],
    palette: { '0': 'transparent', '1': '#000', '2': '#fbbf24', '3': '#fef3c7', '4': '#ef4444' }
  },
  {
    name: "cat",
    color: "#fca5a5", // pink/red
    price: "12¢",
    country: "NOPE",
    grid: [
      "110000000011",
      "121000000121",
      "122111111221",
      "122222222221",
      "121122221121",
      "121122221121",
      "122222222221",
      "122111111221",
      "012144441210",
      "012211112210",
      "001222222100",
      "000111111000"
    ],
    palette: { '0': 'transparent', '1': '#000', '2': '#9ca3af', '3': '#fff', '4': '#f472b6' }
  },
  {
    name: "thumbsup",
    color: "#bef264", // lime/olive green
    price: "32¢",
    country: "GOOD",
    grid: [
      "000011000000",
      "000122100000",
      "000122100000",
      "001222211100",
      "012222222210",
      "012222222210",
      "122222222210",
      "122222222210",
      "122222222100",
      "012222221000",
      "001111110000"
    ],
    palette: { '0': 'transparent', '1': '#000', '2': '#fcd34d' }
  },
  {
    name: "fire",
    color: "#fde047", // mustard yellow
    price: "50¢",
    country: "LIT",
    grid: [
      "000001000000",
      "000012100000",
      "000122210000",
      "001222221000",
      "012223222100",
      "012233322100",
      "122234322210",
      "122334332210",
      "122344432210",
      "012344432100",
      "001233321000",
      "000111110000"
    ],
    palette: { '0': 'transparent', '1': '#000', '2': '#f97316', '3': '#ffffff', '4': '#ffffff' }
  },
  {
    name: "hundred",
    color: "#e879f9", // purple/pink
    price: "99¢",
    country: "PERF",
    grid: [
      "010001110111",
      "121012211221",
      "021012011201",
      "021012011201",
      "021012211221",
      "122101110111",
      "000000000000",
      "111111111111",
      "000000000000"
    ],
    palette: { '0': 'transparent', '1': '#000', '2': '#ef4444' }
  }
];

const PIXEL_SIZE = 6;

const generateBoxShadow = (grid: string[], palette: Record<string, string>) => {
  const shadows: string[] = [];
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const char = grid[y][x];
      if (char !== "0" && palette[char]) {
        shadows.push(`${x * PIXEL_SIZE}px ${y * PIXEL_SIZE}px 0 ${palette[char]}`);
      }
    }
  }
  return shadows.join(", ");
};

interface StampInstance {
  id: string;
  stampIndex: number;
  x: number;
  y: number;
  rotation: number;
  scale: number;
}

export default function MemeStamps() {
  const [isActive, setIsActive] = useState(false);
  const [activeStamps, setActiveStamps] = useState<StampInstance[]>([]);
  const { playBlip } = useRetroAudio();

  const spawnStamp = useCallback(() => {
    const stampIndex = Math.floor(Math.random() * STAMPS.length);
    const x = 5 + Math.random() * 85; 
    const y = 5 + Math.random() * 80; 
    const rotation = (Math.random() - 0.5) * 45; 
    const scale = 0.8 + Math.random() * 0.7;

    setActiveStamps(prev => [
      ...prev,
      {
        id: Math.random().toString(36).substr(2, 9),
        stampIndex,
        x,
        y,
        rotation,
        scale
      }
    ]);
    
    playBlip(-150);
  }, [playBlip]);

  useEffect(() => {
    const handleTrigger = () => {
      if (isActive) return;
      setIsActive(true);
      
      let count = 0;
      const maxStamps = 20;
      
      spawnStamp();
      count++;
      
      const interval = setInterval(() => {
        if (count < maxStamps) {
          spawnStamp();
          count++;
        } else {
          clearInterval(interval);
          setTimeout(() => {
            setActiveStamps([]);
            setTimeout(() => {
              setIsActive(false);
            }, 1000);
          }, 2000);
        }
      }, 500);
    };

    window.addEventListener("trigger-meme", handleTrigger);
    return () => window.removeEventListener("trigger-meme", handleTrigger);
  }, [isActive, spawnStamp]);

  if (!isActive && activeStamps.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {activeStamps.map(stamp => {
          const template = STAMPS[stamp.stampIndex];
          const shadow = generateBoxShadow(template.grid, template.palette);
          
          return (
            <motion.div
              key={stamp.id}
              initial={{ 
                opacity: 0, 
                scale: 3, 
                x: `${stamp.x}vw`, 
                y: `${stamp.y}vh`,
                rotate: stamp.rotation 
              }}
              animate={{ 
                opacity: 1, 
                scale: stamp.scale, 
                x: `${stamp.x}vw`, 
                y: `${stamp.y}vh`,
                rotate: stamp.rotation 
              }}
              exit={{ opacity: 0, transition: { duration: 1 } }}
              transition={{ 
                type: "spring", 
                stiffness: 400, 
                damping: 15,
                opacity: { duration: 0.1 }
              }}
              className="absolute drop-shadow-xl"
              style={{
                width: "140px",
                height: "170px"
              }}
            >
              <div 
                className="w-full h-full bg-[#f8fafc] p-2.5 relative"
                style={{
                  WebkitMaskImage: "radial-gradient(circle 4px at center, transparent 4px, black 4.5px)",
                  WebkitMaskSize: "14px 14px",
                  WebkitMaskPosition: "-7px -7px",
                  maskImage: "radial-gradient(circle 4px at center, transparent 4px, black 4.5px)",
                  maskSize: "14px 14px",
                  maskPosition: "-7px -7px"
                }}
              >
                <div 
                  className="w-full h-full border-2 border-[#1e293b] relative flex justify-center items-center"
                  style={{ 
                    backgroundColor: template.color,
                    backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,0.1) 0px, rgba(255,255,255,0.1) 2px, transparent 2px, transparent 6px)"
                  }}
                >
                  <div className="absolute top-0.5 right-1 text-[14px] font-bold text-[#1e293b] bg-white/80 px-1 rounded-sm tracking-wider">
                    {template.country}
                  </div>
                  
                  <div className="relative" style={{ marginLeft: -PIXEL_SIZE, marginTop: -PIXEL_SIZE }}>
                    <div style={{ width: PIXEL_SIZE, height: PIXEL_SIZE, boxShadow: shadow }} />
                  </div>

                  <div className="absolute bottom-0.5 left-1 text-xl font-bold text-[#1e293b] bg-white/80 px-1 rounded-sm leading-none">
                    {template.price}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
