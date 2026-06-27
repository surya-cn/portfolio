"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/components/layout/ThemeProvider";
import DOMPurify from "isomorphic-dompurify";
import Image from "next/image";

interface Log {
  text: string | React.ReactNode;
  type: "command" | "success" | "error" | "info" | "raw";
}

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [logs, setLogs] = useState<Log[]>([
    { 
      text: (
        <div className="flex items-center gap-4 mb-2">
          <div className="relative w-12 h-12 rounded-full overflow-hidden border border-[var(--accent-cyan)] shadow-[0_0_10px_var(--accent-cyan)] shrink-0">
            <Image src="/assets/logo.png" alt="Logo" fill className="object-cover" />
          </div>
          <div>
            <div className="text-[var(--accent-cyan)] font-bold text-lg">LGXD OS Terminal v1.0</div>
            <div className="text-xs text-[var(--text-secondary)]">The Lazy Genius XD Interactive Shell</div>
          </div>
        </div>
      ), 
      type: "raw" 
    },
    { text: "Type 'help' to see available commands or 'cd <dir>' to navigate.", type: "info" }
  ]);
  
  // History State
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const intervalsRef = useRef<NodeJS.Timeout[]>([]);
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const DIRS = ["home", "about", "products", "contact"];
  
  // Clean up all running intervals on unmount or close
  useEffect(() => {
    if (!isOpen) {
      intervalsRef.current.forEach(clearInterval);
      intervalsRef.current = [];
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      intervalsRef.current.forEach(clearInterval);
    };
  }, []);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
        setShowHint(false);
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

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
      pushLog("CORE:      help, clear, history, theme, date, echo, whoami", "info");
      pushLog("FILES:     cd, ls, pwd, cat, vim, nano", "info");
      pushLog("CONTENT:   about, skills, projects, resume, social, contact", "info");
      pushLog("FUN:       neofetch, sudo, cowsay, ping, hack, konami, game, easter", "info");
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

    // ---- FILESYSTEM ----
    cd: (args) => {
      const arg = args[0];
      if (!arg) {
        pushLog("cd: missing argument", "error");
        return;
      }
      if (DIRS.includes(arg) || arg === "/") {
        const route = arg === "home" || arg === "/" ? "/" : `/${arg}`;
        setTimeout(() => {
          pushLog(`GET ${route} HTTP/1.1`, "info");
          setTimeout(() => {
            pushLog(`Status: 200 OK - Redirecting...`, "success");
            setTimeout(() => {
              router.push(route);
              setIsOpen(false);
            }, 600);
          }, 300);
        }, 100);
      } else {
        pushLog(`cd: no such file or directory: ${escapeHTML(arg)}`, "error");
      }
    },
    ls: () => {
      pushLog(<div className="flex gap-4"><span className="text-blue-400">projects/</span><span>about.txt</span><span>contact.sh</span><span>skills.json</span></div>, "raw");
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
    skills: () => {
      const skillsList = [
        "JIRA", "TestRail", "Confluence", "Git", "PlayStation DevKit", "Xbox Manager",
        "Ring 0 / Kernel", "WinDbg", "CheatEngine", "ProcMon", "VMWare",
        "Charles Proxy", "ADB", "Wireshark", "ironSource", "GORT",
        "TRC", "PMATS", "GDPR", "CCPA", "COPPA",
        "Python", "C", "C#"
      ];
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
      const projs = [
        { name: "ReflexNet", url: "https://github.com/surya-cn/ReflexNet" },
        { name: "PPM", url: "https://github.com/surya-cn/PPM" },
        { name: "Autofi", url: "https://github.com/surya-cn/autofi" },
        { name: "Golmal", url: "https://github.com/surya-cn/golmal" },
        { name: "OpenFck", url: "https://github.com/surya-cn/OpenFck" },
        { name: "PerfAudit", url: "https://github.com/surya-cn/PerfAudit" }
      ];
      pushLog("My Side Projects:", "info");
      projs.forEach(p => {
        pushLog(<div className="ml-4">- <a href={p.url} target="_blank" className="underline text-blue-400 hover:text-blue-300">{p.name}</a></div>, "raw");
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
             pushLog("Status: 200 OK - Download initiated", "success");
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
      pushLog("Navigating to contact page...", "info");
      setTimeout(() => {
        router.push("/contact");
        setIsOpen(false);
      }, 600);
    },

    // ---- FUN / WOW ----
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
        router.push("/#game");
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
    }
  };

  const ALL_COMMANDS = Object.keys(commands);

  const executeCommand = () => {
    if (!query.trim()) return;
    
    const cmdStr = query.trim();
    pushLog(`surya@portfolio:~$ ${cmdStr}`, "command");
    
    setCommandHistory((prev) => [...prev, cmdStr]);
    setHistoryIndex(-1);
    setQuery("");

    const [action, ...args] = cmdStr.toLowerCase().split(" ");

    if (commands[action]) {
      commands[action](args);
    } else {
      pushLog(`bash: ${escapeHTML(action)}: command not found`, "error");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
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

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-x-0 top-[15%] z-50 mx-auto max-w-3xl w-[90%] bg-[#0a0a0a] backdrop-blur-md rounded-xl overflow-hidden border border-green-500/30 shadow-2xl shadow-green-500/10 font-mono"
          >
            {/* Terminal Header */}
            <div className="flex items-center px-4 py-2 border-b border-green-500/30 bg-[#111]">
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500/80 cursor-pointer" onClick={() => setIsOpen(false)} />
                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
              </div>
              <span className="ml-4 text-xs text-green-500/50">surya@portfolio: ~</span>
              <span className="ml-auto text-[10px] border border-green-500/30 rounded px-2 py-1 text-green-500/50 cursor-pointer" onClick={() => setIsOpen(false)}>ESC</span>
            </div>
            
            {showHint && (
              <div className="absolute top-12 right-4 z-50 bg-[#050508] border border-green-500/50 px-3 py-2 rounded flex items-center gap-4 shadow-[0_0_15px_rgba(0,255,0,0.15)]">
                <span className="font-mono text-green-400 text-sm tracking-[0.2em]">
                  ↑ ↑ ↓ ↓ ← → ← →
                </span>
                <button onClick={() => setShowHint(false)} className="text-green-500/50 hover:text-green-400 font-mono text-xs">
                  X
                </button>
              </div>
            )}
            
            <div 
              ref={scrollRef}
              className="h-80 overflow-y-auto p-4 text-sm flex flex-col gap-1 text-green-500/80"
              data-lenis-prevent="true"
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
                <span className="text-green-500 mr-2">surya@portfolio:~$</span>
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  spellCheck={false}
                  autoComplete="off"
                  className="flex-1 bg-transparent outline-none border-none text-white focus:ring-0"
                />
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
