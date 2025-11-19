import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw, Calendar, Trophy, AlertCircle, ChevronRight, ChevronLeft, Sparkles, X, DollarSign, Star, Code, Filter, List, Medal, Tv, Clock } from 'lucide-react';

// --- CONFIGURATION ---
const CFBD_API_KEY = "gTOzxlL5Jr2GKFJaGWfNzLP+TnQE1LsSnviHgPASWVA/AH2JsiXUoDj01Y0nsk6C"; 
const GEMINI_API_KEY = "AIzaSyAGYUU6sxuanY45oMbtpQ15WqeKshsjowk";

const FAVORITE_TEAMS = ["Georgia Tech", "Hawai'i", "Hawaii", "GT", "UH"];

// --- HELPERS ---
const getEspnGroup = (division) => {
  return division === 'fcs' ? '81' : '80'; 
};

const standardizeDivision = (div) => {
  if (!div) return null;
  const d = div.toString().toLowerCase().trim();
  if (d === 'fbs' || d === 'division i-a' || d === 'division 1-a' || d === 'i-a' || d === '1-a') return 'fbs';
  if (d === 'fcs' || d === 'division i-aa' || d === 'division 1-aa' || d === 'i-aa' || d === '1-aa') return 'fcs';
  return d; 
};

// --- GEMINI API UTILITIES ---
const callGemini = async (prompt) => {
  if (!GEMINI_API_KEY) return "Please add a Gemini API Key in App.jsx.";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${GEMINI_API_KEY}`;
  const payload = { contents: [{ parts: [{ text: prompt }] }] };
  
  try {
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!response.ok) throw new Error(`API Error: ${response.status}`);
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "No analysis available.";
  } catch (error) {
    return "AI Analysis unavailable right now.";
  }
};

// --- COMPONENT: TEAM LOGO ---
const TeamLogo = ({ teamName, logoUrl, size = "w-10 h-10" }) => {
  const [imgError, setImgError] = useState(false);
  const getInitials = (name) => name ? name.substring(0, 2).toUpperCase() : "??";
  const getColor = (name) => {
    if (!name) return 'bg-slate-500';
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    const colors = ['bg-red-600', 'bg-blue-600', 'bg-orange-600', 'bg-purple-600', 'bg-green-600', 'bg-yellow-600', 'bg-indigo-600'];
    return colors[Math.abs(hash) % colors.length];
  };

  if (logoUrl && !imgError) {
    return (
      <div className={`${size} relative flex items-center justify-center flex-shrink-0`}>
        <img src={logoUrl} alt={teamName} className="w-full h-full object-contain drop-shadow-sm" onError={() => setImgError(true)} />
      </div>
    );
  }
  return (
    <div className={`${size} ${getColor(teamName)} rounded-full flex items-center justify-center text-white font-bold text-xs shadow-sm border-2 border-white flex-shrink-0`}>
      {getInitials(teamName)}
    </div>
  );
};

// --- COMPONENT: GAME CARD ---
const GameCard = ({ game }) => {
  const isFavorite = FAVORITE_TEAMS.some(fav => 
      game.home_team.includes(fav) || game.away_team.includes(fav)
  );
  
  const getStatusDisplay = () => {
    if (game.status === 'finished') return <span className="font-bold">FINAL</span>;
    if (game.status === 'in_progress') {
      return (
        <span className="text-red-600 font-bold flex items-center gap-1">
           <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"/>
           Q{game.period} • {game.clock}
        </span>
      );
    }
    const date = new Date(game.start_date);
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  const isWinner = (teamScore, oppScore) => {
      if (game.status !== 'finished') return false;
      return parseInt(teamScore) > parseInt(oppScore);
  };

  const BettingBadge = () => {
    if (!game.betting) return null;
    const { spread, overUnder } = game.betting;
    const isFinished = game.status === 'finished';
    let spreadResult = null;
    let totalResult = null;

    if (isFinished && game.home_points !== null && game.away_points !== null) {
      const totalScore = parseFloat(game.home_points) + parseFloat(game.away_points);
      if (parseFloat(game.home_points) + spread > parseFloat(game.away_points)) spreadResult = "HOME COVERS";
      else if (parseFloat(game.home_points) + spread < parseFloat(game.away_points)) spreadResult = "AWAY COVERS";
      else spreadResult = "PUSH";

      if (totalScore > overUnder) totalResult = "OVER";
      else if (totalScore < overUnder) totalResult = "UNDER";
      else totalResult = "PUSH";
    }

    return (
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-medium">
        <div className="flex items-center gap-2 text-slate-500">
          <DollarSign className="w-3 h-3 text-green-600" />
          <span className="uppercase tracking-wider">Odds</span>
        </div>
        <div className="flex gap-3">
          <div className={`px-2 py-1 rounded ${isFinished ? (spreadResult?.includes('HOME') ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600') : 'bg-slate-100 text-slate-600'}`}>
            {isFinished && spreadResult ? (
              <span className="font-bold">{spreadResult} {spread > 0 ? `(+${spread})` : `(${spread})`}</span>
            ) : (
              <span>Line: {game.home_team} {spread > 0 ? `+${spread}` : spread}</span>
            )}
          </div>
          <div className={`px-2 py-1 rounded ${isFinished ? (totalResult === 'OVER' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700') : 'bg-slate-100 text-slate-600'}`}>
            {isFinished && totalResult ? (
               <span className="font-bold">{totalResult} {overUnder}</span>
            ) : (
              <span>O/U: {overUnder}</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  const AIAnalysisBox = () => {
    const [analysis, setAnalysis] = useState(null);
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);

    const generateAnalysis = async () => {
      if (analysis) { setIsOpen(true); return; }
      setLoading(true); setIsOpen(true);
      
      const home = game.home_team;
      const away = game.away_team;
      const hScore = game.home_points || 0;
      const aScore = game.away_points || 0;
      const context = game.status === 'in_progress' ? `It is Q${game.period} with ${game.clock} left.` : "";
      
      let prompt = "";
      if (game.status === 'finished') {
          prompt = `Write a 2-sentence energetic recap of ${away} vs ${home}. Final Score: ${aScore}-${hScore}.`;
      } else if (game.status === 'in_progress') {
          prompt = `Write a dramatic 2-sentence live update for ${away} (${aScore}) at ${home} (${hScore}). ${context}`;
      } else {
          prompt = `Write a 2-sentence hype preview for ${away} at ${home}.`;
      }

      const text = await callGemini(prompt);
      setAnalysis(text);
      setLoading(false);
    };

    if (!isOpen) {
      return (
        <button onClick={generateAnalysis} className="mt-3 w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors">
          <Sparkles className="w-4 h-4" /> AI Analyst
        </button>
      );
    }
    return (
      <div className="mt-3 bg-indigo-50 rounded-lg p-4 relative animate-in fade-in">
        <button onClick={() => setIsOpen(false)} className="absolute top-2 right-2 text-indigo-400"><X className="w-4 h-4" /></button>
        <div className="flex items-center gap-2 mb-2 text-indigo-800 font-bold text-xs uppercase tracking-wider"><Sparkles className="w-3 h-3" /> Gemini Insight</div>
        {loading ? <div className="space-y-2 animate-pulse"><div className="h-2 bg-indigo-200 rounded w-3/4"/><div className="h-2 bg-indigo-200 rounded w-full"/></div> : <p className="text-sm text-indigo-900 leading-relaxed">{analysis}</p>}
      </div>
    );
  };

  return (
    <div className={`bg-white rounded-xl shadow-sm border overflow-hidden mb-4 transition-all ${isFavorite ? 'border-yellow-300 ring-1 ring-yellow-100' : 'border-slate-100'}`}>
      {/* Header */}
      <div className={`px-4 py-2 text-xs font-bold tracking-wide flex justify-between items-center ${game.status === 'in_progress' ? 'bg-red-50 text-slate-700' : 'bg-slate-50 text-slate-500'}`}>
        <div className="flex items-center gap-3">
           {isFavorite && <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" />}
           {getStatusDisplay()}
           {game.broadcast && (
               <span className="flex items-center gap-1 pl-2 border-l border-slate-300 ml-1">
                   <Tv className="w-3 h-3" /> {game.broadcast}
               </span>
           )}
        </div>
        <span className="truncate max-w-[150px]">{game.venue}</span>
      </div>
      
      {game.game_notes && (
          <div className="bg-indigo-50 px-4 py-1 text-[10px] font-black text-center text-indigo-800 uppercase tracking-wider border-b border-indigo-100">
              {game.game_notes}
          </div>
      )}

      {/* Teams */}
      <div className="p-4 flex flex-col gap-4">
        {[ 
            { name: game.away_team, logo: game.away_logo, rank: game.away_rank, score: game.away_points, isHome: false },
            { name: game.home_team, logo: game.home_logo, rank: game.home_rank, score: game.home_points, isHome: true }
        ].map((team, idx) => (
           <div key={idx} className="flex justify-between items-center">
               <div className="flex items-center gap-3">
                   <TeamLogo teamName={team.name} logoUrl={team.logo} />
                   <div>
                       <div className={`font-bold text-lg flex items-center gap-2 ${isWinner(team.score, team.isHome ? game.away_points : game.home_points) ? 'text-slate-900' : 'text-slate-600'}`}>
                           {team.rank && team.rank < 26 && <span className="text-xs text-slate-400 font-normal">#{team.rank}</span>}
                           {team.name}
                       </div>
                       <div className="text-xs text-slate-400">{team.isHome ? 'Home' : 'Away'}</div>
                   </div>
               </div>
               <div className={`text-2xl font-bold font-mono ${isWinner(team.score, team.isHome ? game.away_points : game.home_points) ? 'text-slate-900' : 'text-slate-400'}`}>
                   {team.score !== null ? team.score : '-'}
               </div>
           </div>
        ))}
        
        <BettingBadge />
        <AIAnalysisBox />
      </div>
    </div>
  );
};

// --- COMPONENT: SCORES TAB ---
const ScoresTab = ({ division, week, year, seasonType }) => {
    const [games, setGames] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [cfbdLines, setCfbdLines] = useState({}); 

    useEffect(() => {
        const fetchLines = async () => {
            try {
                const typeParam = seasonType === 'postseason' ? 'postseason' : 'regular';
                const linesRes = await fetch(`https://api.collegefootballdata.com/lines?year=${year}&week=${week}&seasonType=${typeParam}`, {
                    headers: { 'Authorization': `Bearer ${CFBD_API_KEY}` }
                });
                const linesData = await linesRes.json();
                const linesMap = {};
                if (Array.isArray(linesData)) {
                    linesData.forEach(game => {
                        if (game.lines && game.lines.length > 0) {
                            const bestLine = game.lines.find(l => l.provider === 'Bovada') || game.lines[0];
                            linesMap[game.homeTeam] = { spread: bestLine.spread, overUnder: bestLine.overUnder };
                        }
                    });
                }
                setCfbdLines(linesMap);
            } catch (e) { console.warn("Lines fetch failed", e); }
        };
        fetchLines();
    }, [week, year, seasonType]);

    const fetchScores = async () => {
        setLoading(true);
        try {
            const groupId = getEspnGroup(division);
            const espnSeasonType = seasonType === 'postseason' ? 3 : 2;
            const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?groups=${groupId}&limit=200&week=${week}&year=${year}&seasontype=${espnSeasonType}`);
            if (!res.ok) throw new Error("ESPN API Error");
            const data = await res.json();

            const processed = data.events.map(evt => {
                const competition = evt.competitions[0];
                const homeComp = competition.competitors.find(c => c.homeAway === 'home');
                const awayComp = competition.competitors.find(c => c.homeAway === 'away');
                const homeName = homeComp.team.displayName;
                
                let bettingInfo = null;
                if (cfbdLines[homeName]) {
                    bettingInfo = cfbdLines[homeName];
                } else {
                    const matchKey = Object.keys(cfbdLines).find(k => k.includes(homeName) || homeName.includes(k));
                    if (matchKey) bettingInfo = cfbdLines[matchKey];
                }

                return {
                    id: evt.id,
                    start_date: competition.date,
                    venue: competition.venue?.address?.city || evt.name,
                    game_notes: competition.notes?.[0]?.headline, 
                    status: evt.status.type.state === 'post' ? 'finished' : (evt.status.type.state === 'pre' ? 'scheduled' : 'in_progress'),
                    period: evt.status.period,
                    clock: evt.status.displayClock,
                    broadcast: competition.broadcasts?.[0]?.names?.[0],
                    home_team: homeName,
                    home_logo: homeComp.team.logo,
                    home_rank: homeComp.curatedRank?.current < 26 ? homeComp.curatedRank?.current : null,
                    home_points: homeComp.score,
                    away_team: awayComp.team.displayName,
                    away_logo: awayComp.team.logo,
                    away_rank: awayComp.curatedRank?.current < 26 ? awayComp.curatedRank?.current : null,
                    away_points: awayComp.score,
                    betting: bettingInfo
                };
            });
            
            // Sort: Date Only (We will group later)
            setGames(processed);

        } catch (e) {
            console.error(e);
            setError("Could not load live scores.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchScores();
        const interval = setInterval(fetchScores, 30000); 
        return () => clearInterval(interval);
    }, [division, week, year, seasonType, cfbdLines]); 

    // --- ROLLING SCHEDULE LOGIC ---
    // 1. Group by Date Key
    // 2. Sort Date Keys: Today/Future (Asc) -> Past (Asc)
    const getSortedDateKeys = (gamesList) => {
        if (gamesList.length === 0) return [];
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Collect unique date strings and their timestamp
        const uniqueDates = {};
        gamesList.forEach(g => {
            const d = new Date(g.start_date);
            d.setHours(0, 0, 0, 0); // Normalize to midnight
            const timestamp = d.getTime();
            const key = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
            uniqueDates[key] = timestamp;
        });

        return Object.keys(uniqueDates).sort((a, b) => {
            const timeA = uniqueDates[a];
            const timeB = uniqueDates[b];
            
            const isAPast = timeA < today.getTime();
            const isBPast = timeB < today.getTime();

            // If one is past and one is future/today, Future comes first
            if (isAPast && !isBPast) return 1; 
            if (!isAPast && isBPast) return -1;
            
            // Otherwise chronological
            return timeA - timeB;
        });
    };

    const groupGames = (gamesList) => {
        const groups = {};
        gamesList.forEach(game => {
            const dateObj = new Date(game.start_date);
            const key = dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
            if (!groups[key]) groups[key] = [];
            groups[key].push(game);
        });
        return groups;
    };

    const sortGamesInGroup = (groupGames) => {
        return groupGames.sort((a, b) => {
            const aFav = FAVORITE_TEAMS.some(t => a.home_team.includes(t) || a.away_team.includes(t));
            const bFav = FAVORITE_TEAMS.some(t => b.home_team.includes(t) || b.away_team.includes(t));
            if (aFav && !bFav) return -1;
            if (!aFav && bFav) return 1;
            
            const aRank = a.home_rank || a.away_rank ? 1 : 0;
            const bRank = b.home_rank || b.away_rank ? 1 : 0;
            if (aRank > bRank) return -1;
            if (bRank > aRank) return 1;

            return new Date(a.start_date) - new Date(b.start_date);
        });
    };

    const groupedGames = groupGames(games);
    const sortedDateKeys = getSortedDateKeys(games);

    if (loading && games.length === 0) return <div className="p-8 text-center text-slate-500 animate-pulse">Loading Live Scores...</div>;
    if (error) return <div className="p-8 text-center text-red-500">{error}</div>;

    return (
        <div className="pb-20">
            {games.length === 0 ? (
                <div className="text-center py-10 text-slate-400">No games scheduled for this week.</div>
            ) : (
                 sortedDateKeys.map(dateStr => (
                    <div key={dateStr} className="mb-8">
                        <div className="sticky top-[120px] z-0 mb-4 flex items-center gap-4 bg-slate-100/90 backdrop-blur py-2">
                            <div className="h-px bg-slate-300 flex-1"></div>
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-200 px-3 py-1 rounded-full shadow-sm">{dateStr}</span>
                            <div className="h-px bg-slate-300 flex-1"></div>
                        </div>
                        {sortGamesInGroup(groupedGames[dateStr]).map(game => (
                            <GameCard key={game.id} game={game} />
                        ))}
                    </div>
                ))
            )}
        </div>
    );
};

// --- COMPONENT: STANDINGS TAB ---
const StandingsTab = ({ division }) => {
    const [standings, setStandings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStandings = async () => {
            setLoading(true);
            try {
                const year = new Date().getFullYear(); 
                const res = await fetch(`https://api.collegefootballdata.com/records?year=${year}`, {
                    headers: { 'Authorization': `Bearer ${CFBD_API_KEY}` }
                });
                if (!res.ok) throw new Error("CFBD Error");
                const data = await res.json();
                
                const confs = {};
                data.forEach(tm => {
                    if (division === 'fbs' && ['SEC', 'ACC', 'Big Ten', 'Big 12', 'Pac-12', 'American Athletic', 'Conference USA', 'Mid-American', 'Mountain West', 'Sun Belt', 'FBS Independents'].includes(tm.conference)) {
                         if(!confs[tm.conference]) confs[tm.conference] = [];
                         confs[tm.conference].push(tm);
                    } else if (division === 'fcs' && !['SEC', 'ACC', 'Big Ten', 'Big 12', 'Pac-12', 'American Athletic', 'Conference USA', 'Mid-American', 'Mountain West', 'Sun Belt', 'FBS Independents'].includes(tm.conference)) {
                         if(!confs[tm.conference]) confs[tm.conference] = [];
                         confs[tm.conference].push(tm);
                    }
                });
                setStandings(confs);
            } catch (e) { console.error(e); } 
            finally { setLoading(false); }
        };
        fetchStandings();
    }, [division]);

    if (loading) return <div className="p-8 text-center text-slate-500">Loading Standings...</div>;

    return (
        <div className="pb-20 px-4 flex flex-col gap-6 pt-4">
             {Object.keys(standings).sort().map(confName => {
                 const teams = standings[confName].sort((a,b) => b.conferenceGames.wins - a.conferenceGames.wins);
                 return (
                     <div key={confName} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                         <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 font-bold text-slate-700 text-sm uppercase tracking-wide">{confName}</div>
                         <div className="divide-y divide-slate-100">
                             <div className="flex px-4 py-2 bg-white text-xs font-bold text-slate-400"><div className="flex-1">Team</div><div className="w-12 text-center">Conf</div><div className="w-12 text-center">Ovr</div></div>
                             {teams.map(team => (
                                 <div key={team.team} className="flex px-4 py-3 items-center hover:bg-slate-50">
                                     <div className="flex-1 font-medium text-sm text-slate-800">{team.team}</div>
                                     <div className="w-12 text-center text-sm font-mono text-slate-600">{team.conferenceGames.wins}-{team.conferenceGames.losses}</div>
                                     <div className="w-12 text-center text-sm font-mono text-slate-400">{team.total.wins}-{team.total.losses}</div>
                                 </div>
                             ))}
                         </div>
                     </div>
                 );
             })}
        </div>
    );
};

// --- MAIN APP ---
export default function App() {
  const [activeTab, setActiveTab] = useState('scores');
  const [division, setDivision] = useState('fbs');
  
  const [week, setWeek] = useState(1); 
  const [year, setYear] = useState(2024);
  const [seasonType, setSeasonType] = useState('regular'); 

  useEffect(() => {
      const fetchCalendar = async () => {
        try {
            const now = new Date();
            const currentYear = now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear();
            setYear(currentYear);

            const res = await fetch(`https://api.collegefootballdata.com/calendar?year=${currentYear}`, {
                headers: { 'Authorization': `Bearer ${CFBD_API_KEY}` }
            });
            if (!res.ok) return;
            const calendar = await res.json();
            const nowTime = now.getTime();
            
            const currentWeekObj = calendar.find(w => {
                const start = new Date(w.firstGameStart).getTime();
                const end = new Date(w.lastGameStart).getTime() + 86400000; 
                return nowTime >= start && nowTime <= end;
            });

            if (currentWeekObj) {
                setWeek(currentWeekObj.week);
                setSeasonType(currentWeekObj.seasonType);
            } else {
                 if (now.getMonth() === 0 || now.getMonth() === 11) {
                     setSeasonType('postseason');
                     setWeek(1);
                 }
            }
        } catch (e) { console.error(e); }
      };
      fetchCalendar();
  }, []);

  const handleWeekChange = (direction) => {
    if (seasonType === 'regular') {
      const nextWeek = week + direction;
      if (nextWeek > 16) {
        setSeasonType('postseason');
        setWeek(1);
      } else if (nextWeek < 1) {
        setWeek(1);
      } else {
        setWeek(nextWeek);
      }
    } else {
      if (direction < 0) {
        setSeasonType('regular');
        setWeek(16);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 font-sans flex flex-col">
      <div className="bg-slate-900 text-white sticky top-0 z-20 shadow-md">
        <div className="max-w-md mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-yellow-400" />
            <h1 className="text-xl font-bold tracking-tight">CFB Live</h1>
          </div>
          <div className="relative">
            <select value={division} onChange={(e) => setDivision(e.target.value)} className="appearance-none bg-slate-800 border border-slate-700 text-white text-xs font-bold py-1 pl-3 pr-8 rounded-full focus:outline-none focus:ring-2 focus:ring-yellow-500">
              <option value="fbs">FBS</option>
              <option value="fcs">FCS</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400"><Filter className="w-3 h-3" /></div>
          </div>
        </div>
        
        {activeTab === 'scores' && (
            <div className="max-w-md mx-auto px-2 pb-3">
            <div className="flex justify-between items-center bg-slate-800 rounded-lg p-1">
                <button onClick={() => handleWeekChange(-1)} className="p-2 text-slate-400 hover:text-white transition-colors"><ChevronLeft className="w-5 h-5" /></button>
                <div className="flex items-center gap-3">
                <div className="flex flex-col items-center">
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wide">
                         {seasonType === 'postseason' ? "POSTSEASON" : `WEEK ${week}`}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold">{year}</span>
                </div>
                </div>
                <button onClick={() => handleWeekChange(1)} className="p-2 text-slate-400 hover:text-white transition-colors"><ChevronRight className="w-5 h-5" /></button>
            </div>
            </div>
        )}
      </div>

      <main className="max-w-md mx-auto px-4 py-6 flex-grow w-full">
          {activeTab === 'scores' ? 
             <ScoresTab division={division} week={week} year={year} seasonType={seasonType} /> 
             : 
             <StandingsTab division={division} />
          }
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-lg z-50 pb-safe">
         <div className="max-w-md mx-auto flex justify-around p-2">
             <button onClick={() => setActiveTab('scores')} className={`flex flex-col items-center gap-1 p-2 rounded-lg w-24 transition-colors ${activeTab === 'scores' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-slate-600'}`}><List className="w-6 h-6" /><span className="text-xs font-bold">Scores</span></button>
             <button onClick={() => setActiveTab('standings')} className={`flex flex-col items-center gap-1 p-2 rounded-lg w-24 transition-colors ${activeTab === 'standings' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-slate-600'}`}><Medal className="w-6 h-6" /><span className="text-xs font-bold">Standings</span></button>
         </div>
      </div>
    </div>
  );
}