"use client";

import {
  Calendar,
  FileText,
  ListChecks,
  LogOut,
  Plus,
  Shield,
  Users,
} from "lucide-react";
import type { Player } from "@/lib/types";

export type ActiveTab = "calendar" | "matches" | "squad" | "registry";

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
  const tabs: {
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "calendar",
      label: "Calendário",
      shortLabel: "Agenda",
      icon: <Calendar className="h-4 w-4" />,
    },
    {
      id: "matches",
      label: "Jogos",
      shortLabel: "Jogos",
      icon: <ListChecks className="h-4 w-4" />,
    },
    {
      id: "squad",
      label: "Elenco & Stats",
      shortLabel: "Elenco",
      icon: <Users className="h-4 w-4" />,
    },
    ...(isAdminMode
      ? [
          {
            id: "registry" as const,
            label: "Cadastro & Família",
            shortLabel: "Cadastro",
            icon: <FileText className="h-4 w-4" />,
          },
        ]
      : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-base-300 bg-base-100">
        <div className="navbar mx-auto max-w-7xl gap-2 px-3 sm:px-6">
          {/* Brand */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-col">
              <span className="truncate text-base font-bold leading-tight text-base-content sm:text-lg">
                {teamName}
              </span>
              <span className="hidden text-xs text-base-content/60 sm:block">
                Calendário, Presença &amp; Estatísticas
              </span>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <div className="hidden md:block">
            <div role="tablist" className="tabs tabs-box">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={`tab gap-1.5 ${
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
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1.5 rounded-box border border-base-300 bg-base-200/60 px-2.5 py-1.5 text-xs">
              <span className="font-mono font-bold text-base-content/70">
                #{currentPlayer.number}
              </span>
              <span className="max-w-[90px] truncate font-semibold text-base-content sm:max-w-none">
                {currentPlayer.name}
              </span>
              {isAdminMode && (
                <span className="badge badge-neutral badge-xs hidden gap-0.5 sm:inline-flex">
                  <Shield className="h-2.5 w-2.5" />
                  Admin
                </span>
              )}
            </div>

            {isAdminMode && (
              <button
                type="button"
                onClick={onNewGame}
                title="Novo Jogo"
                className="btn btn-primary btn-sm btn-square sm:btn-sm sm:w-auto sm:px-3 sm:gap-1"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Novo Jogo</span>
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              title="Sair"
              className="btn btn-ghost btn-sm btn-square border border-base-300 sm:w-auto sm:px-3 sm:gap-1"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="dock dock-sm z-30 border-t border-base-300 bg-base-100 md:hidden">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={active ? "dock-active text-primary" : "text-base-content/70"}
            >
              {tab.icon}
              <span className="dock-label text-[11px]">{tab.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
