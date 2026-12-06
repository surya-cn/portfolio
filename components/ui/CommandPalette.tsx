"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useTheme } from "@/components/layout/ThemeProvider";
import DOMPurify from "isomorphic-dompurify";
import { useRetroAudio } from "@/hooks/useRetroAudio";
import BreakOverlay from "@/components/ui/BreakOverlay";
import { SKILL_CATEGORIES, PRODUCTS } from "@/lib/content";
import { ROUTES, fun, funSubpath } from "@/lib/routes";

interface Log {
  text: string | React.ReactNode;
  type: "command" | "success" | "error" | "info" | "raw";
}

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showHint, setShowHint] = useState(false);
  const INITIAL_LOGS: Log[] = [
    { 
      text: (
        <div className="mb-6 mt-2 text-center">
          <div className="font-heading text-xl md:text-3xl mb-2 leading-loose">
            <span className="text-[var(--accent-yellow)] [text-shadow:2px_2px_0_var(--accent-purple)]">LGXD </span>
            <span className="text-[var(--accent-purple)] [text-shadow:2px_2px_0_var(--accent-yellow)]">Terminal</span>
          </div>
          <div className="text-[14px] text-green-500/70 font-mono tracking-widest uppercase mt-2">
            The Lazy Genius XD Interactive Shell
          </div>
        </div>
      ), 
      type: "raw" 
    },
    { text: "Type 'help' to see available commands or 'cd <dir>' to navigate.", type: "info" }
  ];

  const [logs, setLogs] = useState<Log[]>(INITIAL_LOGS);
  
  // History State
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  
  const [isBroken, setIsBroken] = useState(false);
  
  const [isBooting, setIsBooting] = useState(false);
  const [bootProgress, setBootProgress] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const intervalsRef = useRef<NodeJS.Timeout[]>([]);
  const router = useRouter();
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  const shouldReduceMotion = useReducedMotion();
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    const transparencyMedia = window.matchMedia("(prefers-reduced-transparency: reduce)");
    setReduceTransparency(transparencyMedia.matches);
    const handler = (e: MediaQueryListEvent) => setReduceTransparency(e.matches);
    transparencyMedia.addEventListener?.("change", handler);
    return () => transparencyMedia.removeEventListener?.("change", handler);
  }, []);

  // Audio Engine
  const {
    isMuted,
    toggleMute,
    playBoot,
    playBlip,
    playTick,
    playConfirm,
    playError,
    playShutdown,
    playBGM,
    stopBGM,
    ensureCtxRunning
  } = useRetroAudio();

  const DIRS = ["home", "about", "products", "contact", "games", "world", "classic"];
  
  const triggerBootSequence = useCallback(() => {
    intervalsRef.current.forEach(clearInterval);
    intervalsRef.current = [];
    
    setIsBooting(true);
    setBootProgress(0);
    playBoot();
    
    const startTime = performance.now();
    const bootInterval = setInterval(() => {
      const elapsed = performance.now() - startTime;
      
      if (elapsed < 1000) {
        // 0 to 1s: 0-25%
        setBootProgress((elapsed / 1000) * 25);
      } else if (elapsed < 2500) {
        // 1s to 2.5s: 25-100%
        const phase2Elapsed = elapsed - 1000;
        setBootProgress(25 + (phase2Elapsed / 1500) * 75);
      } else {
        // Finished
        setBootProgress(100);
        clearInterval(bootInterval);
        setTimeout(() => {
          setIsBooting(false);
        }, 100);
      }
    }, 16);
    
    intervalsRef.current.push(bootInterval);
  }, [playBoot]);

  const hasOpenedRef = useRef(false);

  // Clean up all running intervals on unmount or close
  useEffect(() => {
    if (!isOpen) {
      intervalsRef.current.forEach(clearInterval);
      intervalsRef.current = [];
      
      if (hasOpenedRef.current) {
        playShutdown();
      }
      
      stopBGM();
      setIsBooting(false);
      setBootProgress(0);
    } else {
      hasOpenedRef.current = true;
      triggerBootSequence();
    }
  }, [isOpen, playShutdown, stopBGM, triggerBootSequence]);

  // Unified BGM manager
  useEffect(() => {
    if (isOpen && !isBooting && !isMuted) {
      playBGM();
    } else {
      stopBGM();
    }
  }, [isOpen, isBooting, isMuted, playBGM, stopBGM]);

  useEffect(() => {
    return () => {
      intervalsRef.current.forEach(clearInterval);
      stopBGM();
    };
  }, [stopBGM]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (funSubpath(pathname) === null) return; // only active inside the fun site
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        
        // Unlocking the AudioContext requires a synchronous call within a user gesture.
        // We call this here (ignoring the promise) so ctx.resume() is executed synchronously 
        // within the browser's trusted event context, before any React state updates.
        ensureCtxRunning().catch(() => {});
        
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
        setShowHint(false);
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [ensureCtxRunning, pathname]);

  useEffect(() => {
    if (isOpen && !isBooting && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen, isBooting]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const pushLog = (text: string | React.ReactNode, type: Log["type"]) => {
    setLogs((prev) => [...prev, { text, type }]);
  };

  const escapeHTML = (str: string) => DOMPurify.sanitize(str);

  // Command Registry
  const commands: Record<string, (args: string[]) => void> = {
    // ---- CORE & NAVIGATION ----
    help: () => {
      pushLog("Available commands:", "info");
      pushLog("CORE:      help, clear, history, theme, date, echo, whoami, login, main", "info");
      pushLog("FILES:     cd, ls, pwd, cat, vim, nano", "info");
      pushLog("CONTENT:   about, skills, projects, games, resume, social, contact", "info");
      pushLog("FUN:       neofetch, sudo, cowsay, ping, hack, konami, game, easter, break, meme", "info");
      pushLog("Hint: Use TAB for autocomplete, UP/DOWN for history.", "success");
    },
    clear: () => {
      intervalsRef.current.forEach(clearInterval);
      intervalsRef.current = [];
      setLogs([]);
    },
    history: () => {
      if (commandHistory.length === 0) {
        pushLog("No history.", "info");
        return;
      }
      commandHistory.forEach((cmd, i) => {
        pushLog(`  ${i + 1}  ${cmd}`, "info");
      });
    },
    theme: () => {
      toggleTheme();
      pushLog(`Theme switched to ${theme === "dark" ? "Light" : "Dark"} mode`, "success");
    },
    date: () => {
      pushLog(new Date().toString(), "info");
    },
    echo: (args) => {
      pushLog(escapeHTML(args.join(" ")), "info");
    },
    whoami: () => {
      pushLog("surya-cn - QA Validator & Automation Engineer", "success");
    },
    world: () => {
      pushLog("Engaging WebGL engine... Initializing 3D World...", "info");
      setTimeout(() => {
        router.push(ROUTES.world);
        setIsOpen(false);
      }, 500);
    },
    main: () => {
      pushLog("Leaving ReflexOS... Opening the main portfolio...", "info");
      setTimeout(() => {
        router.push(ROUTES.home);
        setIsOpen(false);
      }, 500);
    },
    portfolio: () => commands.main([]),
    classic: () => {
      pushLog("Switching to lightweight Classic mode...", "info");
      setTimeout(() => {
        router.push(ROUTES.classic);
        setIsOpen(false);
      }, 500);
    },
    login: () => {
      pushLog("Initiating secure admin override...", "info");
      setTimeout(() => {
        pushLog("GET /sys-override/login HTTP/1.1", "info");
        setTimeout(() => {
          pushLog("Status: 302 Found - Redirecting to authentication gateway...", "success");
          setTimeout(() => {
            router.push(ROUTES.adminLogin);
            setIsOpen(false);
          }, 800);
        }, 300);
      }, 300);
    },

    // ---- FILESYSTEM ----
    cd: (args) => {
      const arg = args[0];
      if (!arg) {
        pushLog("cd: missing argument", "error");
        return;
      }
      if (DIRS.includes(arg) || arg === "/") {
        // "home" and "/" open the fun-site gate; everything else lives under /fun
        const route = arg === "home" || arg === "/" ? ROUTES.gate : fun(`/${arg}`);
        setTimeout(() => {
          pushLog(`GET ${route} HTTP/1.1`, "info");
          setTimeout(() => {
            pushLog(`Status: 200 OK - Redirecting...`, "success");
            
            if (arg === "games") {
              setTimeout(() => pushLog("Booting cartridge... Loading save file...", "info"), 150);
            }

            setTimeout(() => {
              router.push(route);
              setIsOpen(false);
            }, arg === "games" ? 900 : 600);
          }, 300);
        }, 100);
      } else {
        pushLog(`cd: no such file or directory: ${escapeHTML(arg)}`, "error");
      }
    },
    ls: () => {
      pushLog(<div className="flex gap-4"><span className="text-blue-400">projects/</span><span>about.txt</span><span>contact.sh</span><span>skills.json</span><span className="text-[var(--accent-cyan)]">games.rom</span></div>, "raw");
    },
    pwd: () => {
      pushLog("/home/surya/portfolio", "info");
    },
    cat: (args) => {
      const arg = args[0];
      if (!arg) {
        pushLog("cat: missing operand", "error");
        return;
      }
      if (arg === "about.txt") commands.about([]);
      else if (arg === "projects/") pushLog("cat: projects/: Is a directory", "error");
      else if (arg === "contact.sh") commands.contact([]);
      else if (arg === "skills.json") commands.skills([]);
      else if (arg === "games.rom") commands.games([]);
      else pushLog(`cat: ${escapeHTML(arg)}: No such file or directory`, "error");
    },
    vim: () => pushLog("Just kidding, you'll never leave vim.", "error"),
    nano: () => pushLog("Nano? Real hackers use vim.", "info"),

    // ---- CONTENT ----
    about: () => {
      pushLog("Surya CN - Senior QA Engineer | Anti-Cheat & AdTech Validation Specialist", "success");
      pushLog("Driving AAA Game Quality & Compliance across PC, Console, and Mobile.", "info");
      pushLog("-> Type 'cd about' to visit my full interactive profile page.", "raw");
    },
    bio: () => commands.about([]),
    games: () => {
      pushLog("My Personal Gaming Backlog & Currently Playing", "success");
      pushLog("-> Type 'cd games' to enter the collection.", "raw");
    },
    skills: () => {
      const skillsList = SKILL_CATEGORIES.flatMap((c) => c.skills);
      let i = 0;
      const id = setInterval(() => {
        if (i >= skillsList.length) {
          clearInterval(id);
          return;
        }
        pushLog(`[##########] 100% ${skillsList[i]}`, "success");
        i++;
      }, 150); // Speed up interval to account for more skills
      intervalsRef.current.push(id);
    },
    projects: () => {
      pushLog("My Side & Featured Projects:", "info");
      PRODUCTS.forEach((p) => {
        if (p.url) {
          pushLog(
            <div className="ml-4">
              - <a href={p.url} target="_blank" rel="noopener noreferrer" className="underline text-blue-400 hover:text-blue-300">{p.name}</a>: {p.description}
            </div>,
            "raw"
          );
        }
      });
    },
    resume: () => {
      pushLog("Generating resume...", "info");
      let count = 1;
      const id = setInterval(() => {
        if (count === 1) pushLog("[#####---------------] 25%", "info");
        else if (count === 2) pushLog("[##########----------] 50%", "info");
        else if (count === 3) pushLog("[###############-----] 75%", "info");
        else if (count === 4) {
          pushLog("[####################] 100%", "success");
          clearInterval(id);
          setTimeout(() => {
             pushLog("Status: 200 OK - Download initiated (if local resume is present). For direct contact: suryankapali9@gmail.com", "success");
             const link = document.createElement('a');
             link.href = '/resume.pdf';
             link.download = 'Surya_CN_Resume.pdf';
             document.body.appendChild(link);
             link.click();
             document.body.removeChild(link);
          }, 400);
        }
        count++;
      }, 750);
      intervalsRef.current.push(id);
    },
    cv: () => commands.resume([]),
    social: () => {
      pushLog(<div>GitHub: <a href="https://github.com/surya-cn" target="_blank" className="underline text-blue-400 hover:text-blue-300">github.com/surya-cn</a></div>, "raw");
      pushLog(<div>LinkedIn: <a href="https://www.linkedin.com/in/surya-c-n/" target="_blank" className="underline text-blue-400 hover:text-blue-300">linkedin.com/in/surya-c-n</a></div>, "raw");
      pushLog(<div>Instagram: <a href="https://www.instagram.com/thelazygeniusxd/" target="_blank" className="underline text-blue-400 hover:text-blue-300">instagram.com/thelazygeniusxd</a></div>, "raw");
      pushLog(<div>Steam: <a href="https://steamcommunity.com/id/thelazygeniusxd/" target="_blank" className="underline text-blue-400 hover:text-blue-300">steamcommunity.com/id/thelazygeniusxd</a></div>, "raw");
    },
    links: () => commands.social([]),
    contact: () => {
      pushLog("Connecting to secure channel...", "info");
      setTimeout(() => {
        router.push(ROUTES.contact);
        setIsOpen(false);
      }, 500);
    },

    // ---- FUN & MISC ----
    break: () => {
      setIsBroken(true);
      playError();
      pushLog("FATAL ERROR: SCREEN INTEGRITY COMPROMISED", "error");
      setTimeout(() => {
        setIsBroken(false);
        pushLog("System recovered.", "success");
      }, 3000);
    },
    meme: () => {
      pushLog("Meme injection sequence initiated...", "info");
      window.dispatchEvent(new CustomEvent("trigger-meme"));
      setTimeout(() => setIsOpen(false), 500);
    },
    neofetch: () => {
      const startDate = new Date('2022-08-18');
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - startDate.getTime());
      const diffYears = (diffTime / (1000 * 60 * 60 * 24 * 365.25)).toFixed(1);

      const logo = [
        "   \\\\\\\\\\\\   ",
        "  \\\\\\\\\\\\\\\\  ",
        " \\\\\\\\\\\\\\\\\\\\ ",
        " \\\\\\\\\\\\\\\\\\\\ ",
        "  \\\\\\\\\\\\\\\\  ",
        "   \\\\\\\\\\\\   "
      ];
      const stats = [
        "OS: LGXD OS",
        "User: Surya C N",
        `Uptime: ${diffYears} years breaking AAA games`,
        "Theme: " + (theme === "dark" ? "Dark Mode" : "Light Mode"),
        "Languages: Kannada, English, Hindi"
      ];
      pushLog(<div className="flex gap-4">
        <div className="text-[var(--accent-cyan)] whitespace-pre font-mono">{logo.join('\n')}</div>
        <div className="flex flex-col">{stats.map((s,i) => <span key={i}>{s}</span>)}</div>
      </div>, "raw");
    },
    sudo: (args) => {
      if (args.length === 0) pushLog("usage: sudo command", "error");
      else pushLog(`sudo: ${escapeHTML(args.join(" "))}: permission denied — nice try though 😏`, "error");
    },
    cowsay: (args) => {
      const text = args.length > 0 ? escapeHTML(args.join(" ")) : "Moo.";
      const border = "-".repeat(text.length + 2);
      const cow = `
 ${border}
< ${text} >
 ${border}
        \\   ^__^
         \\  (oo)\\_______
            (__)\\       )\\/\\
                ||----w |
                ||     ||
`;
      pushLog(<pre className="text-white">{cow}</pre>, "raw");
    },
    ping: (args) => {
      const site = args[0] || "127.0.0.1";
      const sanitized = escapeHTML(site);
      let count = 0;
      const id = setInterval(() => {
        if (count >= 4) {
          clearInterval(id);
          pushLog(`--- ${sanitized} ping statistics ---`, "info");
          pushLog(`4 packets transmitted, 4 received, 0% packet loss`, "info");
          return;
        }
        const ms = (Math.random() * 30 + 10).toFixed(1);
        pushLog(`64 bytes from ${sanitized}: icmp_seq=${count+1} ttl=115 time=${ms} ms`, "info");
        count++;
      }, 800);
      intervalsRef.current.push(id);
    },
    hack: () => {
      let count = 0;
      const id = setInterval(() => {
        if (count > 15) {
          clearInterval(id);
          pushLog("ACCESS DENIED — nice try 😄", "error");
          return;
        }
        pushLog(`[${Math.random().toString(36).substring(2)}] Bypassing mainframe firewall...`, "info");
        count++;
      }, 100);
      intervalsRef.current.push(id);
    },
    konami: () => {
      setShowHint(true);
      pushLog("Easter Egg protocol hint engaged. See overlay.", "success");
    },
    game: () => {
      pushLog("Initializing game engine...", "success");
      setTimeout(() => {
        router.push(`${ROUTES.classic}#game`);
        setIsOpen(false);
      }, 800);
    },
    mario: () => commands.game([]),
    easter: () => {
      pushLog("Discovered Easter Eggs:", "info");
      pushLog("- konami (Engage protocol)", "success");
      pushLog("- hack (Bypass mainframe)", "success");
      pushLog("- game / mario (Load emulator)", "success");
      pushLog("- vim (Try it)", "success");
      pushLog("- break (Stress test)", "success");
      pushLog("- meme (Deploy payload)", "success");
    }
  };

  const ALL_COMMANDS = Object.keys(commands);

  const executeCommand = () => {
    if (isBroken) return;
    if (!query.trim()) {
      playBlip(100);
      if (inputRef.current) inputRef.current.focus();
      return;
    }
    
    const cmdStr = query.trim();
    pushLog(`surya@portfolio:~$ ${cmdStr}`, "command");
    
    setCommandHistory((prev) => [...prev, cmdStr]);
    setHistoryIndex(-1);
    setQuery("");

    const [action, ...args] = cmdStr.toLowerCase().split(" ");

    if (commands[action]) {
      commands[action](args);
      playConfirm();
    } else {
      pushLog(`bash: ${escapeHTML(action)}: command not found`, "error");
      playError();
    }
    
    // Maintain focus on input
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleBackspace = () => {
    if (isBroken) return;
    playBlip(-50);
    setQuery(prev => prev.slice(0, -1));
    if (inputRef.current) inputRef.current.focus();
  };

  const handleReboot = () => {
    if (isBroken) return;
    playBlip(100);
    setLogs(INITIAL_LOGS);
    setQuery("");
    setShowHint(false);
    triggerBootSequence();
  };

  const handleDpad = (direction: "Up" | "Down" | "Left" | "Right") => {
    if (isBroken) return;
    playBlip(50);
    if (direction === "Up") {
      if (commandHistory.length > 0) {
        const nextIndex = historyIndex + 1 < commandHistory.length ? historyIndex + 1 : historyIndex;
        setHistoryIndex(nextIndex);
        setQuery(commandHistory[commandHistory.length - 1 - nextIndex]);
      }
    } else if (direction === "Down") {
      if (historyIndex > 0) {
        const nextIndex = historyIndex - 1;
        setHistoryIndex(nextIndex);
        setQuery(commandHistory[commandHistory.length - 1 - nextIndex]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setQuery("");
      }
    } else if (direction === "Left" || direction === "Right") {
      if (inputRef.current) {
        const input = inputRef.current;
        const currentPos = input.selectionStart || 0;
        const newPos = direction === "Left" 
          ? Math.max(0, currentPos - 1) 
          : Math.min(query.length, currentPos + 1);
        
        setTimeout(() => {
          input.setSelectionRange(newPos, newPos);
        }, 0);
      }
    }
    if (inputRef.current) inputRef.current.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isBroken) {
      e.preventDefault();
      return;
    }
    if (e.key === "Enter") {
      executeCommand();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const nextIndex = historyIndex + 1 < commandHistory.length ? historyIndex + 1 : historyIndex;
        setHistoryIndex(nextIndex);
        setQuery(commandHistory[commandHistory.length - 1 - nextIndex]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex > 0) {
        const nextIndex = historyIndex - 1;
        setHistoryIndex(nextIndex);
        setQuery(commandHistory[commandHistory.length - 1 - nextIndex]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setQuery("");
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const current = query.toLowerCase();
      
      if (current.startsWith("cd ")) {
        const partial = current.substring(3);
        const match = DIRS.find(d => d.startsWith(partial));
        if (match) setQuery(`cd ${match}`);
      } else {
        const match = ALL_COMMANDS.find(c => c.startsWith(current));
        if (match) setQuery(match);
      }
    }
  };

  if (funSubpath(pathname) === null) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-0 z-50 ${reduceTransparency ? "bg-black/90" : "bg-black/60 backdrop-blur-sm"}`}
            onClick={() => setIsOpen(false)}
          />
          {/* Full-viewport centering wrapper — flex-based to avoid Framer Motion transform conflicts */}
          <div className="fixed inset-0 z-[60] flex items-start md:items-center justify-center pt-4 md:pt-0 pointer-events-none" onClick={() => setIsOpen(false)}>
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            transition={
              shouldReduceMotion
                ? { duration: 0.15 }
                : { type: "spring", bounce: 0, duration: 0.35 }
            }
            className="max-w-5xl w-[95%] max-h-[95vh] overflow-y-auto bg-[var(--accent-purple)] rounded-t-[2rem] rounded-b-[4rem] md:rounded-t-[4rem] md:rounded-b-[8rem] border-[6px] border-[rgba(0,0,0,0.5)] shadow-pixel font-mono flex flex-col md:flex-row items-center justify-between p-4 md:p-8 gap-4 md:gap-8 pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* LEFT WING: D-Pad & Start/Select */}
            <div className="flex flex-row md:flex-col items-center justify-center gap-6 md:gap-12 shrink-0 order-2 md:order-1 pt-4 md:pt-12 w-full md:w-auto">
              {/* D-Pad */}
              <div className="relative w-20 h-20 md:w-28 md:h-28 shrink-0">
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-6 md:h-8 bg-[#222] rounded-sm shadow-[2px_2px_0_#000]"></div>
                <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-6 md:w-8 bg-[#222] rounded-sm shadow-[2px_2px_0_#000]"></div>
                <div className="absolute top-1/2 left-1/2 w-5 h-5 -translate-x-1/2 -translate-y-1/2 bg-[#111] rounded-full pointer-events-none z-10"></div>
                
                <button onClick={() => handleDpad("Up")} className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-7 md:w-8 md:h-10 hover:bg-[#333] active:bg-[#111] transition-colors rounded-t-sm z-20"></button>
                <button onClick={() => handleDpad("Down")} className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-7 md:w-8 md:h-10 hover:bg-[#333] active:bg-[#111] transition-colors rounded-b-sm z-20"></button>
                <button onClick={() => handleDpad("Left")} className="absolute left-0 top-1/2 -translate-y-1/2 w-7 h-6 md:w-10 md:h-8 hover:bg-[#333] active:bg-[#111] transition-colors rounded-l-sm z-20"></button>
                <button onClick={() => handleDpad("Right")} className="absolute right-0 top-1/2 -translate-y-1/2 w-7 h-6 md:w-10 md:h-8 hover:bg-[#333] active:bg-[#111] transition-colors rounded-r-sm z-20"></button>
              </div>

              {/* Start / Select (ESC) */}
              <div className="flex gap-3 md:gap-6 items-end shrink-0">
                <div className="flex flex-col items-center">
                  <button 
                    onClick={() => {
                      playBlip(150);
                      setIsOpen(false);
                    }}
                    className="w-10 h-3 md:w-12 md:h-3.5 bg-[#444] rounded-full shadow-[2px_2px_0_#111] border-2 border-black -rotate-[20deg] hover:translate-y-0.5 hover:shadow-[1px_1px_0_#111] transition-all"
                  />
                  <span className="text-[#381a53] text-[6px] md:text-[7px] font-bold mt-1.5 -rotate-[20deg] pointer-events-none">SELECT (ESC)</span>
                </div>
                <div className="flex flex-col items-center">
                  <button 
                    onClick={handleReboot}
                    className="w-10 h-3 md:w-12 md:h-3.5 bg-[#444] rounded-full shadow-[2px_2px_0_#111] border-2 border-black -rotate-[20deg] hover:translate-y-0.5 hover:shadow-[1px_1px_0_#111] active:translate-y-1 active:shadow-[0_0_0_#111] transition-all" 
                  />
                  <span className="text-[#381a53] text-[6px] md:text-[7px] font-bold mt-1.5 -rotate-[20deg] pointer-events-none">START (BOOT)</span>
                </div>
              </div>
            </div>

            {/* CENTER: Screen Bezel & Lens */}
            <div className="flex-1 w-full bg-[#151515] rounded-t-[1.5rem] rounded-b-[2.5rem] md:rounded-t-[2rem] md:rounded-b-[4rem] p-4 md:px-10 md:pt-10 md:pb-8 border-4 border-[#111] relative shadow-inner order-1 md:order-2">
              
              {/* Power LED (Top Right of Lens) */}
              <div className="absolute top-1 right-3 md:top-2 md:right-6 flex flex-col items-center gap-0.5 md:gap-1 z-10">
                <div className="w-2 h-2 md:w-2.5 md:h-2.5 rounded-full bg-green-500 shadow-[0_0_8px_#0f0] mb-0.5"></div>
                <span className="text-[5px] md:text-[6px] text-[#888] font-sans tracking-widest uppercase text-center hidden sm:block">POWER</span>
              </div>
              
              {/* The Actual Terminal Screen */}
              <div className="bg-[#0a0f0a] p-1 border-4 border-black shadow-inner relative h-56 md:h-[350px] w-full mt-2 md:mt-0">
                {isBroken && <BreakOverlay />}
                
                {isBooting ? (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-[#0a0f0a]">
                    <div className="text-[var(--text-primary)] font-heading text-4xl mb-8 opacity-80 tracking-widest">
                      LGXD
                    </div>
                    <div className="w-48 h-2 border-2 border-[#333] p-[1px]">
                      <div className="h-full bg-[var(--text-primary)] transition-none" style={{ width: `${bootProgress}%` }} />
                    </div>
                  </div>
                ) : (
                  <>
                    {showHint && (
                      <div className="absolute top-2 right-2 z-50 bg-[var(--bg-primary)] border-2 border-[var(--border)] px-2 py-1 flex items-center gap-2 shadow-pixel">
                        <span className="font-mono text-[var(--text-primary)] text-[14px] tracking-widest">
                          ↑↑↓↓←→←→
                        </span>
                        <button onClick={() => setShowHint(false)} className="text-green-500/50 hover:text-green-400 font-mono text-[14px]">
                          X
                        </button>
                      </div>
                    )}
                    <div 
                      ref={scrollRef}
                      className="h-full overflow-y-auto p-4 text-sm md:text-base flex flex-col gap-2 text-green-500/80"
                      data-lenis-prevent="true"
                      onClick={() => inputRef.current?.focus()}
                    >
                  {logs.map((log, i) => (
                    <div key={i} className={`
                      ${log.type === "command" ? "text-white" : ""}
                      ${log.type === "success" ? "text-green-400" : ""}
                      ${log.type === "error" ? "text-red-400" : ""}
                      ${log.type === "info" ? "text-green-500/60" : ""}
                      ${log.type === "raw" ? "" : ""}
                    `}>
                      {log.text}
                    </div>
                  ))}
                  
                  <div className="flex items-center mt-2 text-white">
                    <span className="text-green-500 mr-2">surya:~$</span>
                    <input
                      ref={inputRef}
                      type="text"
                      value={query}
                      onChange={(e) => {
                        if (isBroken) return;
                        setQuery(e.target.value);
                        playTick();
                      }}
                      onKeyDown={handleKeyDown}
                      spellCheck={false}
                      autoComplete="off"
                      className="flex-1 bg-transparent outline-none border-none text-white focus:ring-0 text-sm md:text-base p-0 m-0"
                    />
                  </div>
                    </div>
                  </>
                )}
              </div>
              
              {/* Brand Logo */}
              <div className="absolute -bottom-1 md:-bottom-1 left-1/2 -translate-x-1/2 pointer-events-none">
                 <span className="text-[10px] md:text-[12px] text-[#888] font-sans font-black italic tracking-widest uppercase">LGXD <span className="font-normal">ADVANCE</span></span>
              </div>
            </div>

            {/* RIGHT WING: A/B Buttons & Speaker & Mute */}
            <div className="flex flex-row md:flex-col items-center justify-center gap-6 md:gap-12 shrink-0 order-3 w-full md:w-auto md:pb-6">
              
              {/* A/B Buttons */}
              <div className="flex gap-4 md:gap-5 -rotate-[20deg] shrink-0 mt-0 md:mt-12">
                <div className="flex flex-col items-center gap-1 mt-6">
                  <button 
                    onClick={handleBackspace}
                    className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-gray-200 shadow-[2px_4px_0_#999] border-2 border-black active:translate-y-1 active:shadow-[1px_2px_0_#999] hover:bg-white transition-colors" 
                  />
                  <span className="text-[#381a53] font-sans font-bold text-xs uppercase tracking-widest pointer-events-none">B</span>
                </div>
                <div className="flex flex-col items-center gap-1 mb-6">
                  <button 
                    onClick={executeCommand}
                    className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-gray-200 shadow-[2px_4px_0_#999] border-2 border-black active:translate-y-1 active:shadow-[1px_2px_0_#999] hover:bg-white transition-colors" 
                  />
                  <span className="text-[#381a53] font-sans font-bold text-xs uppercase tracking-widest pointer-events-none">A</span>
                </div>
              </div>

              {/* Speaker Grille */}
              <div className="flex flex-col gap-1.5 md:gap-2 -rotate-[15deg]">
                <div className="flex gap-1.5 md:gap-2 justify-center">
                  <div className="w-8 md:w-12 h-1.5 md:h-2 rounded-full bg-[#381a53] opacity-60"></div>
                </div>
                <div className="flex gap-1.5 md:gap-2 justify-center">
                  <div className="w-10 md:w-16 h-1.5 md:h-2 rounded-full bg-[#381a53] opacity-60"></div>
                </div>
                <div className="flex gap-1.5 md:gap-2 justify-center">
                  <div className="w-10 md:w-16 h-1.5 md:h-2 rounded-full bg-[#381a53] opacity-60"></div>
                </div>
                <div className="flex gap-1.5 md:gap-2 justify-center">
                  <div className="w-8 md:w-12 h-1.5 md:h-2 rounded-full bg-[#381a53] opacity-60"></div>
                </div>
              </div>
              
              {/* Mute Toggle */}
              <button 
                onClick={toggleMute}
                className="flex flex-col items-center group cursor-pointer absolute top-6 right-6 md:static"
                title="Toggle Background Music"
              >
                <div className={`relative w-4 h-4 flex items-center justify-center transition-all ${isMuted ? 'scale-100 drop-shadow-[0_0_4px_#f00]' : 'scale-110 drop-shadow-[0_0_4px_#0f0]'}`}>
                  <div className={`w-1 h-2 absolute left-0 top-1/2 -translate-y-1/2 ${isMuted ? 'bg-red-500' : 'bg-green-500'}`}></div>
                  <div className={`w-2 h-3 absolute left-1 top-1/2 -translate-y-1/2 before:content-[''] before:absolute before:w-1 before:h-4 before:-right-1 before:top-1/2 before:-translate-y-1/2 ${isMuted ? 'bg-red-500 before:bg-red-500' : 'bg-green-500 before:bg-green-500'}`}></div>
                  {!isMuted && (
                    <>
                      <div className="absolute left-4 w-[2px] h-2 bg-green-500 top-1/2 -translate-y-1/2"></div>
                      <div className="absolute left-5 w-[2px] h-3 bg-green-500 top-1/2 -translate-y-1/2"></div>
                    </>
                  )}
                  {isMuted && (
                    <div className="absolute left-4 text-[10px] leading-none text-red-500 font-sans font-bold -translate-y-1/2 top-1/2">X</div>
                  )}
                </div>
                <span className="text-[6px] md:text-[7px] font-sans font-black tracking-widest uppercase mt-2 text-black">SOUND</span>
              </button>

            </div>
          </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
