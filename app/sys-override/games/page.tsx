import { getGames } from "@/app/actions/games";
import AddGameForm from "./AddGameForm";
import GameAdminCard from "./GameAdminCard";
import OverlayManagerForm from "./OverlayManagerForm";
import LogoutButton from "./LogoutButton";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function GamesAdminPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect("/sys-override/login");
  }

  const games = await getGames();

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] p-6 md:p-12 pb-32">
      <div className="max-w-5xl mx-auto flex flex-col gap-12">
        
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 border-b-4 border-[var(--border)] pb-6">
          <div>
            <h1 className="text-3xl font-heading text-[var(--accent-purple)] drop-shadow-[2px_2px_0_var(--text-primary)]">SYS_OVERRIDE</h1>
            <p className="font-mono text-[var(--text-secondary)] mt-2">Games Database Management</p>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/games" className="font-mono text-sm underline decoration-[var(--accent-cyan)] decoration-2 underline-offset-4 hover:text-[var(--accent-cyan)] transition-colors">
              VIEW LIVE PAGE
            </Link>
            <LogoutButton />
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
          
          {/* Left Column: Form */}
          <div className="lg:col-span-1 sticky top-6">
            <AddGameForm />
            <OverlayManagerForm />
          </div>

          {/* Right Column: Existing Games */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <h2 className="font-heading text-xl text-[var(--text-primary)] mb-2">
              Existing Entries ({games.length})
            </h2>
            
            {games.length === 0 ? (
              <p className="font-mono text-[var(--text-secondary)] italic border-2 border-dashed border-[var(--border)] p-8 text-center">
                No games found in the database.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {games.map(game => (
                  <GameAdminCard key={game.id} game={game} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
