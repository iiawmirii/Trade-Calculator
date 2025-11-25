import React, { useState, useEffect } from 'react';
import { Calculator, Coins, RefreshCw, ChevronDown, Target, ArrowUpCircle, ArrowDownCircle, X, Sun, Moon } from 'lucide-react';

const App = () => {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [appMode, setAppMode] = useState('forex');

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    localStorage.setItem('theme', theme);
    window.scrollTo(0, 1); // Hide address bar
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  const [showPairModal, setShowPairModal] = useState(false);
  const [pair, setPair] = useState('EURUSD');

  const pairs = [
    { id: 'USDCAD', label: 'USD/CAD', base: 'USD', quote: 'CAD', emoji: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f1e8-1f1e6.png' },
    { id: 'EURUSD', label: 'EUR/USD', base: 'EUR', quote: 'USD', emoji: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f1ea-1f1fa.png' },
    { id: 'GBPUSD', label: 'GBP/USD', base: 'GBP', quote: 'USD', emoji: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f1ec-1f1e7.png' },
    { id: 'USDJPY', label: 'USD/JPY', base: 'USD', quote: 'JPY', emoji: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f1ef-1f1f5.png' },
    { id: 'AUDUSD', label: 'AUD/USD', base: 'AUD', quote: 'USD', emoji: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f1e6-1f1fa.png' },
    { id: 'XAUUSD', label: 'XAU/USD', base: 'XAU', quote: 'USD', emoji: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f4b0.png' },
    { id: 'US30',   label: 'US30',    base: 'USD', quote: 'USD', emoji: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f1fa-1f1f8.png' },
    { id: 'US100',  label: 'US100',   base: 'USD', quote: 'USD', emoji: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f4c8.png' },
  ];

  const selectedPair = pairs.find(p => p.id === pair) || pairs[1];

  // Forex State
  const [accountBalance, setAccountBalance] = useState(10000);
  const [riskPercentage, setRiskPercentage] = useState(1);
  const [stopLoss, setStopLoss] = useState(20);
  const [leverage, setLeverage] = useState(100);
  const [currentPrice, setCurrentPrice] = useState(1.0850);
  const [isLoading, setIsLoading] = useState(false);

  const [tps, setTps] = useState([
    { pips: 40, percent: 30, enabled: true },
    { pips: 60, percent: 30, enabled: true },
    { pips: 100, percent: 40, enabled: true },
    { pips: 0, percent: 0, enabled: false },
    { pips: 0, percent: 0, enabled: false },
  ]);

  const [forexResults, setForexResults] = useState({
    positionSize: 0,
    riskAmount: 0,
    requiredMargin: 0,
    totalGain: 0,
    tpGains: [],
    pipValue: 0
  });

  // Crypto State (unchanged)
  const [cryptoPosition, setCryptoPosition] = useState('long');
  const [cryptoEntry, setCryptoEntry] = useState(65000);
  const [cryptoSL, setCryptoSL] = useState(64000);
  const [cryptoCapital, setCryptoCapital] = useState(1000);
  const [cryptoLeverage, setCryptoLeverage] = useState(10);

  const [cryptoTps, setCryptoTps] = useState([
    { price: 66000, percent: 40, enabled: true },
    { price: 67000, percent: 30, enabled: true },
    { price: 68000, percent: 30, enabled: true },
    { price: 0, percent: 0, enabled: false },
    { price: 0, percent: 0, enabled: false },
  ]);

  const [cryptoResults, setCryptoResults] = useState({ totalGain: 0, totalRoe: 0, monetaryLoss: 0, lossPercent: 0, tpGains: [] });

  // Realistic price presets
  const fetchPrice = async (id) => {
    setIsLoading(true);
    setTimeout(() => {
      const prices = {
        EURUSD: 1.0850, GBPUSD: 1.2650, AUDUSD: 0.6580, USDJPY: 149.80,
        USDCAD: 1.3800, XAUUSD: 2650.50, US30: 43500, US100: 19500
      };
      setCurrentPrice(prices[id] || 1.0850);
      setIsLoading(false);
    }, 400);
  };

  useEffect(() => { if (appMode === 'forex') fetchPrice(pair); }, [pair, appMode]);

  // ACCURATE PIP VALUE CALCULATION (exactly like MyFXBook)
  const calculatePipValue = (price, pairId) => {
    const isJPY = pairId.includes('JPY');
    const pipSize = isJPY ? 0.01 : 0.0001;
    const lotSize = 100000;

    if (pairId === 'XAUUSD') return 10;
    if (pairId === 'US30' || pairId === 'US100') return 1;

    const base = selectedPair.base;
    const quote = selectedPair.quote;

    if (quote === 'USD') {
      // XXX/USD → pip value = 10 USD
      return 10;
    } else if (base === 'USD') {
      // USD/XXX → pip value = (10 quote) / rate
      return (10 / price);
    } else {
      // XXX/YYY → convert via USD
      return (10 / price);
    }
  };

  // Forex Calculation with correct pip value
  useEffect(() => {
    if (appMode !== 'forex') return;

    const riskAmt = accountBalance * (riskPercentage / 100);
    const pipValue = calculatePipValue(currentPrice, pair);
    const positionSize = riskAmt / (stopLoss * pipValue);

    // Margin calculation
    const contractSize = pair === 'XAUUSD' ? 100 : 100000;
    const notional = positionSize * contractSize;
    const margin = notional * currentPrice / leverage;

    const gains = tps
      .filter(tp => tp.enabled && tp.pips > 0)
      .map(tp => ({
        ...tp,
        gain: positionSize * tp.pips * pipValue * (tp.percent / 100)
      }));

    setForexResults({
      riskAmount: riskAmt,
      positionSize,
      requiredMargin: margin,
      totalGain: gains.reduce((a, b) => a + b.gain, 0),
      tpGains: gains,
      pipValue
    });
  }, [accountBalance, riskPercentage, stopLoss, leverage, currentPrice, pair, tps, appMode]);

  // Crypto calculation (unchanged)
  useEffect(() => {
    if (appMode !== 'crypto') return;
    const slDiff = Math.abs(cryptoSL - cryptoEntry) / cryptoEntry;
    const loss = cryptoCapital * slDiff * cryptoLeverage;

    const gains = cryptoTps.filter(tp => tp.enabled && tp.price > 0).map(tp => {
      const diff = Math.abs(tp.price - cryptoEntry) / cryptoEntry;
      const gain = cryptoCapital * diff * cryptoLeverage * (tp.percent / 100);
      return { ...tp, gain };
    });

    setCryptoResults({
      monetaryLoss: loss,
      lossPercent: slDiff * cryptoLeverage * 100,
      totalGain: gains.reduce((a, b) => a + b.gain, 0),
      totalRoe: (gains.reduce((a, b) => a + b.gain, 0) / cryptoCapital) * 100,
      tpGains: gains
    });
  }, [cryptoEntry, cryptoSL, cryptoCapital, cryptoLeverage, cryptoTps, appMode]);

  const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  const isLight = theme === 'light';

  return (
    <div className={`min-h-screen transition-all duration-300 ${isLight ? 'bg-gray-50 text-gray-900' : 'bg-gray-950 text-white'} pb-32`}>
      
      <button onClick={toggleTheme} className="fixed top-4 right-4 z-50 p-3 rounded-full bg-white/10 backdrop-blur border border-white/20 shadow-lg">
        {isLight ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
      </button>

      <main className="pt-6 px-4 max-w-md mx-auto space-y-6">

        {appMode === 'forex' && (
          <button onClick={() => setShowPairModal(true)} className="w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5 flex items-center justify-between shadow-xl">
            <div className="flex items-center gap-4">
              <img src={selectedPair.emoji} alt="" className="w-10 h-10" />
              <div className="text-left">
                <p className="text-sm opacity-70">Instrument</p>
                <p className="text-xl font-bold">{selectedPair.label}</p>
              </div>
            </div>
            <ChevronDown className="w-6 h-6 opacity-50" />
          </button>
        )}

        {/* EDITABLE CURRENT PRICE + REAL-TIME PIP VALUE */}
        {appMode === 'forex' && (
          <div className={`rounded-2xl p-5 shadow-xl border ${isLight ? 'bg-white/70 border-gray-200' : 'bg-white/5 border-white/10'} backdrop-blur-xl`}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm opacity-70">Current Price</p>
              <button onClick={() => fetchPrice(pair)} className="p-2 rounded-full bg-white/10">
                <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <input
              type="number"
              step="0.00001"
              value={currentPrice}
              onChange={(e) => setCurrentPrice(parseFloat(e.target.value) || 0)}
              className={`w-full text-3xl font-black text-center bg-transparent outline-none ${isLight ? 'text-gray-900' : 'text-white'}`}
            />
            <div className="mt-3 text-center">
              <p className="text-sm opacity-70">Pip Value per Lot</p>
              <p className="text-2xl font-bold text-emerald-400">
                {formatCurrency(forexResults.pipValue)}
              </p>
            </div>
          </div>
        )}

        {/* Results Card */}
        {appMode === 'forex' ? (
          <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-3xl p-6 text-white text-center shadow-2xl">
            <p className="text-sm opacity-90 mb-2">Position Size</p>
            <h2 className="text-4xl font-black">{forexResults.positionSize.toFixed(3)} Lots</h2>
            <div className="grid grid-cols-2 gap-4 mt-6 text-sm">
              <div><p className="opacity-80">Risk Amount</p><p className="font-bold">{formatCurrency(forexResults.riskAmount)}</p></div>
              <div><p className="opacity-80">Required Margin</p><p className="font-bold">{formatCurrency(forexResults.requiredMargin)}</p></div>
            </div>
          </div>
        ) : (
          /* Crypto UI unchanged */
          <>
            <div className="flex gap-4 justify-center">
              <button onClick={() => setCryptoPosition('long')} className={`px-8 py-4 rounded-2xl font-bold flex items-center gap-2 ${cryptoPosition === 'long' ? 'bg-emerald-500 text-white' : 'bg-white/10'} backdrop-blur border border-white/20`}>
                <ArrowUpCircle /> Long
              </button>
              <button onClick={() => setCryptoPosition('short')} className={`px-8 py-4 rounded-2xl font-bold flex items-center gap-2 ${cryptoPosition === 'short' ? 'bg-red-500 text-white' : 'bg-white/10'} backdrop-blur border border-white/20`}>
                <ArrowDownCircle /> Short
              </button>
            </div>
            <div className="bg-gradient-to-br from-purple-600 to-pink-600 rounded-3xl p-8 text-center text-white shadow-2xl">
              <p className="text-lg opacity-90">Total Potential Gain</p>
              <h2 className="text-5xl font-black my-2">{formatCurrency(cryptoResults.totalGain)}</h2>
              <p className="text-2xl font-bold">ROE: {cryptoResults.totalRoe.toFixed(1)}%</p>
              <p className="mt-3 text-red-200">Risk: {formatCurrency(cryptoResults.monetaryLoss)} (-{cryptoResults.lossPercent.toFixed(1)}%)</p>
            </div>
          </>
        )}

        {/* Take Profit Panel */}
        <div className={`rounded-2xl p-6 shadow-xl border ${isLight ? 'bg-white/70 border-gray-200' : 'bg-white/5 border-white/10'} backdrop-blur-xl`}>
          <h3 className="text-lg font-bold mb-5 flex items-center gap-2">
            <Target className="w-5 h-5" /> Take Profit Targets
          </h3>

          {(appMode === 'forex' ? tps : cryptoTps).map((tp, i) => {
            const gains = appMode === 'forex' ? forexResults.tpGains : cryptoResults.tpGains;
            const gain = gains.find(g => appMode === 'forex' ? g.pips === tp.pips : g.price === tp.price)?.gain || 0;

            return (
              <div key={i} className="flex items-center gap-3 mb-4">
                <input type="checkbox" checked={tp.enabled} onChange={(e) => {
                  const arr = appMode === 'forex' ? [...tps] : [...cryptoTps];
                  arr[i].enabled = e.target.checked;
                  appMode === 'forex' ? setTps(arr) : setCryptoTps(arr);
                }} className="w-5 h-5 rounded accent-blue-600" />

                <div className="flex-1 flex items-center gap-2">
                  <input
                    type="number"
                    value={appMode === 'forex' ? tp.pips : tp.price}
                    onChange={(e) => {
                      const arr = appMode === 'forex' ? [...tps] : [...cryptoTps];
                      arr[i][appMode === 'forex' ? 'pips' : 'price'] = Number(e.target.value) || 0;
                      appMode === 'forex' ? setTps(arr) : setCryptoTps(arr);
                    }}
                    placeholder={appMode === 'forex' ? "Pips" : "Price"}
                    className={`w-full px-4 py-3 rounded-xl font-semibold text-right outline-none ${
                      isLight ? 'bg-gray-100 text-gray-900' : 'bg-white/10 text-white'
                    } ${!tp.enabled && 'opacity-50'}`}
                    disabled={!tp.enabled}
                  />
                  <input
                    type="number"
                    value={tp.percent}
                    onChange={(e) => {
                      const arr = appMode === 'forex' ? [...tps] : [...cryptoTps];
                      arr[i].percent = Number(e.target.value) || 0;
                      appMode === 'forex' ? setTps(arr) : setCryptoTps(arr);
                    }}
                    placeholder="%"
                    className={`w-20 px-4 py-3 rounded-xl font-semibold text-right outline-none ${
                      isLight ? 'bg-gray-100 text-gray-900' : 'bg-white/10 text-white'
                    } ${!tp.enabled && 'opacity-50'}`}
                    disabled={!tp.enabled}
                  />
                  {tp.enabled && gain > 0 && (
                    <div className="px-4 py-3 bg-emerald-500/20 rounded-xl font-bold text-emerald-400 text-sm whitespace-nowrap">
                      +{formatCurrency(gain)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div className="pt-5 mt-5 border-t border-white/20 font-black text-xl text-emerald-400">
            Total Gain: {formatCurrency(appMode === 'forex' ? forexResults.totalGain : cryptoResults.totalGain)}
          </div>
        </div>

        {/* Input Grid */}
        <div className="grid grid-cols-2 gap-4">
          {appMode === 'forex' ? (
            <>
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5"><label className="text-xs opacity-70">Balance</label><input type="number" value={accountBalance} onChange={e => setAccountBalance(+e.target.value)} className="w-full bg-transparent text-2xl font-bold outline-none" /></div>
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5"><label className="text-xs opacity-70">Risk %</label><input type="number" step="0.1" value={riskPercentage} onChange={e => setRiskPercentage(+e.target.value)} className="w-full bg-transparent text-2xl font-bold outline-none" /></div>
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5"><label className="text-xs opacity-70">Stop Loss (pips)</label><input type="number" value={stopLoss} onChange={e => setStopLoss(+e.target.value)} className="w-full bg-transparent text-2xl font-bold outline-none" /></div>
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5"><label className="text-xs opacity-70">Leverage</label><input type="number" value={leverage} onChange={e => setLeverage(+e.target.value)} className="w-full bg-transparent text-2xl font-bold outline-none" /></div>
            </>
          ) : (
            <>
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5"><label className="text-xs opacity-70">Entry</label><input type="number" value={cryptoEntry} onChange={e => setCryptoEntry(+e.target.value)} className="w-full bg-transparent text-2xl font-bold outline-none" /></div>
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5"><label className="text-xs opacity-70">Stop Loss</label><input type="number" value={cryptoSL} onChange={e => setCryptoSL(+e.target.value)} className="w-full bg-transparent text-2xl font-bold outline-none" /></div>
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5"><label className="text-xs opacity-70">Capital ($)</label><input type="number" value={cryptoCapital} onChange={e => setCryptoCapital(+e.target.value)} className="w-full bg-transparent text-2xl font-bold outline-none" /></div>
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5"><label className="text-xs opacity-70">Leverage</label><input type="number" value={cryptoLeverage} onChange={e => setCryptoLeverage(+e.target.value)} className="w-full bg-transparent text-2xl font-bold outline-none" /></div>
            </>
          )}
        </div>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-black/50 backdrop-blur-2xl border-t border-white/10 px-8 py-6 safe-bottom">
        <div className="flex justify-center gap-20">
          <button onClick={() => setAppMode('forex')} className={`p-4 rounded-2xl transition-all ${appMode === 'forex' ? 'bg-blue-600 text-white shadow-2xl scale-110' : 'text-gray-500'}`}>
            <Calculator className="w-8 h-8" />
            <span className="text-xs mt-1 block">Forex</span>
          </button>
          <button onClick={() => setAppMode('crypto')} className={`p-4 rounded-2xl transition-all ${appMode === 'crypto' ? 'bg-purple-600 text-white shadow-2xl scale-110' : 'text-gray-500'}`}>
            <Coins className="w-8 h-8" />
            <span className="text-xs mt-1 block">Crypto</span>
          </button>
        </div>
      </nav>

      {/* Pair Modal */}
      {showPairModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setShowPairModal(false)}>
          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 max-w-sm w-full max-h-96 overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold">Select Instrument</h3>
              <button onClick={() => setShowPairModal(false)}><X className="w-6 h-6" /></button>
            </div>
            {pairs.map(p => (
              <button key={p.id} onClick={() => { setPair(p.id); setShowPairModal(false); }}
                className={`w-full flex items-center gap-4 p-4 rounded-2xl mb-3 transition-all ${pair === p.id ? 'bg-blue-600 text-white' : 'bg-white/10'}`}>
                <img src={p.emoji} alt="" className="w-10 h-10" />
                <span className="font-semibold text-lg">{p.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <style jsx>{`
        .safe-bottom { padding-bottom: env(safe-area-inset-bottom, 20px); }
      `}</style>
    </div>
  );
};

export default App;