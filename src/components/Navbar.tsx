"use client";

import { Calendar, ListChecks, LogOut, Plus, Shield, Users } from "lucide-react";
import type { Player } from "@/lib/types";

export type ActiveTab = "calendar" | "matches" | "squad";

interface NavbarProps {
  teamName: string;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  currentPlayer: Player;
  onLogout: () => void;
  onNewGame: () => void;
}

export function Navbar({
  teamName,
  activeTab,
  onTabChange,
  currentPlayer,
  onLogout,
  onNewGame,
}: NavbarProps) {
  const isAdminMode = Boolean(currentPlayer.isAdmin);
  const tabs: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: "calendar", label: "Calendar", icon: <Calendar className="h-4 w-4" /> },
    { id: "matches", label: "Matches", icon: <ListChecks className="h-4 w-4" /> },
    { id: "squad", label: "Squad & Stats", icon: <Users className="h-4 w-4" /> },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-base-300 bg-base-100">
      <div className="navbar mx-auto max-w-7xl flex-wrap gap-3 px-4 sm:px-6">
        {/* Brand */}
        <div className="flex-1">
          <div className="flex flex-col">
            <span className="text-base font-bold leading-tight text-base-content sm:text-lg">
              {teamName}
            </span>
            <span className="text-xs text-base-content/60">
              Game Calendar &amp; Attendance
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="order-3 w-full sm:order-2 sm:w-auto">
          <div role="tablist" className="tabs tabs-box w-full sm:w-auto">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`tab flex-1 gap-1.5 sm:flex-initial ${
                    active ? "tab-active font-semibold" : ""
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Logged-in User & Actions */}
        <div className="order-2 flex items-center gap-2 sm:order-3">
          <div className="flex items-center gap-2 rounded-box border border-base-300 bg-base-200/60 px-3 py-1.5 text-xs">
            <span className="font-mono font-bold text-base-content/70">
              #{currentPlayer.number}
            </span>
            <span className="font-semibold text-base-content">
              {currentPlayer.name}
            </span>
            {isAdminMode && (
              <span className="badge badge-neutral badge-xs gap-0.5">
                <Shield className="h-2.5 w-2.5" />
                Admin
              </span>
            )}
          </div>

          {isAdminMode && (
            <button
              type="button"
              onClick={onNewGame}
              className="btn btn-primary btn-sm gap-1"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Game</span>
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            className="btn btn-ghost btn-sm gap-1 border border-base-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
