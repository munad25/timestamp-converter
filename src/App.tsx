import { useState, useEffect } from 'react';

interface ConversionResult {
  timestamp: number;
  timestampMs: number;
  iso8601: string;
  dateTimeUTC: string;
  dateTimeLocal: string;
  postgresTimestamp: string;
  mysqlDatetime: string;
  mysqlDate: string;
  sqliteDatetime: string;
  phpDateTime: string;
}

export default function App() {
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [masterDate, setMasterDate] = useState<Date>(new Date());
  const [result, setResult] = useState<ConversionResult | null>(null);

  // Update current time display every second (independent from forms)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  // Initialize master date with current time only on first load
  useEffect(() => {
    const now = new Date();
    setMasterDate(now);
    updateConversionResult(now);
  }, []);

  const updateConversionResult = (date: Date) => {
    // Format for PostgreSQL with timezone
    const isoStr = date.toISOString();
    const pgTimestamp = isoStr.replace('T', ' ').replace(/\.\d{3}Z$/, '+00');
    
    console.log('PostgreSQL Timestamp:', pgTimestamp); // Debug log
    
    const conversionResult: ConversionResult = {
      timestamp: Math.floor(date.getTime() / 1000),
      timestampMs: date.getTime(),
      iso8601: isoStr,
      dateTimeUTC: date.toLocaleString('en-US', { timeZone: 'UTC' }),
      dateTimeLocal: date.toLocaleString(),
      postgresTimestamp: pgTimestamp,
      mysqlDatetime: isoStr.slice(0, 19).replace('T', ' '),
      mysqlDate: isoStr.slice(0, 10),
      sqliteDatetime: isoStr.slice(0, 19).replace('T', ' '),
      phpDateTime: isoStr.slice(0, 19).replace('T', ' ')
    };
    setResult(conversionResult);
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      // You could add a toast notification here
      console.log(`Copied ${label}: ${text}`);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const updateMasterDate = (input: string, type: 'timestamp' | 'iso8601' | 'utc' | 'local') => {
    try {
      let date: Date;
      
      if (type === 'timestamp') {
        const timestamp = parseInt(input);
        if (isNaN(timestamp)) return;
        
        if (timestamp > 1e12) {
          // Milliseconds
          date = new Date(timestamp);
        } else {
          // Seconds
          date = new Date(timestamp * 1000);
        }
      } else if (type === 'iso8601') {
        date = new Date(input);
      } else if (type === 'utc') {
        date = new Date(input);
      } else {
        // Local time - parse as local date/time
        const dateStr = input.replace('T', ' ');
        date = new Date(dateStr);
      }
      
      if (isNaN(date.getTime())) return;
      
      setMasterDate(date);
      updateConversionResult(date);
    } catch (error) {
      // Handle error silently
    }
  };

  // Get formatted values from master date
  const getFormattedValues = () => {
    const ts = Math.floor(masterDate.getTime() / 1000);
    const isoString = masterDate.toISOString();
    const utcDateStr = isoString.split('T')[0];
    const utcTimeStr = isoString.split('T')[1].split('.')[0];
    const utcSecondsStr = masterDate.getSeconds().toString();
    const localDateStr = masterDate.toLocaleDateString('en-CA');
    const localTimeStr = masterDate.toTimeString().split(' ')[0];
    const localSecondsStr = masterDate.getSeconds().toString();
    
    return {
      timestamp: ts.toString(),
      iso8601: isoString,
      utcDate: utcDateStr,
      utcTime: utcTimeStr,
      utcSeconds: utcSecondsStr,
      localDate: localDateStr,
      localTime: localTimeStr,
      localSeconds: localSecondsStr
    };
  };

  const formatted = getFormattedValues();





  const loadCurrentTime = () => {
    const now = new Date();
    setMasterDate(now);
    updateConversionResult(now);
  };



  const handleUtcFieldChange = (field: 'date' | 'time' | 'seconds', value: string) => {
    const current = getFormattedValues();
    let newDateStr = '';
    let newTimeStr = '';
    
    if (field === 'date') {
      newDateStr = value;
      const timeParts = (current.utcTime || '00:00').split(':');
      newTimeStr = `${timeParts[0]}:${timeParts[1]}:${current.utcSeconds || '00'}`;
    } else if (field === 'time') {
      newDateStr = current.utcDate;
      const timeParts = value.split(':');
      if (timeParts.length === 2) {
        newTimeStr = `${value}:${current.utcSeconds || '00'}`;
      } else {
        newTimeStr = value;
      }
    } else if (field === 'seconds') {
      newDateStr = current.utcDate;
      const timeParts = (current.utcTime || '00:00').split(':');
      newTimeStr = `${timeParts[0]}:${timeParts[1]}:${value}`;
    }
    
    if (newDateStr && newTimeStr) {
      const dateTimeStr = `${newDateStr}T${newTimeStr}Z`;
      updateMasterDate(dateTimeStr, 'utc');
    }
  };

  const handleLocalFieldChange = (field: 'date' | 'time' | 'seconds', value: string) => {
    const current = getFormattedValues();
    let newDateStr = '';
    let newTimeStr = '';
    
    if (field === 'date') {
      newDateStr = value;
      const timeParts = (current.localTime || '00:00').split(':');
      newTimeStr = `${timeParts[0]}:${timeParts[1]}:${current.localSeconds || '00'}`;
    } else if (field === 'time') {
      newDateStr = current.localDate;
      const timeParts = value.split(':');
      if (timeParts.length === 2) {
        newTimeStr = `${value}:${current.localSeconds || '00'}`;
      } else {
        newTimeStr = value;
      }
    } else if (field === 'seconds') {
      newDateStr = current.localDate;
      const timeParts = (current.localTime || '00:00').split(':');
      newTimeStr = `${timeParts[0]}:${timeParts[1]}:${value}`;
    }
    
    if (newDateStr && newTimeStr) {
      // For local time, create date in local timezone
      const [hours, minutes, seconds] = newTimeStr.split(':');
      const newDate = new Date();
      const [year, month, day] = newDateStr.split('-').map(Number);
      newDate.setFullYear(year, month - 1, day);
      newDate.setHours(parseInt(hours), parseInt(minutes), parseInt(seconds || '0'), 0);
      
      setMasterDate(newDate);
      updateConversionResult(newDate);
    }
  };

  return (
    <div className="min-h-screen gradient-bg">
      <div className="min-h-screen bg-black/20 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-12 animate-fade-in">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full mb-4">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="text-5xl font-bold text-white mb-4">Timestamp Converter</h1>
            <p className="text-xl text-white/80">Convert between Unix timestamps, ISO 8601, and human-readable dates</p>
          </div>
          
          {/* Current Time Section */}
          <div className="glass-effect rounded-2xl p-8 mb-8 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center mr-4">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Current Time</h2>
                  <p className="text-gray-600">Real-time timestamp information</p>
                </div>
              </div>
              <button
                onClick={loadCurrentTime}
                className="group relative inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-white transition-all duration-300 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full hover:from-blue-600 hover:to-purple-700 focus:outline-none focus:ring-4 focus:ring-blue-300 transform hover:scale-105 shadow-lg"
              >
                <span className="mr-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </span>
                Refresh Now
                <div className="absolute inset-0 rounded-full bg-white opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>
              </button>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                <h3 className="text-sm font-semibold text-blue-800 mb-1">Unix Timestamp</h3>
                <p className="text-lg font-mono text-blue-900">{Math.floor(currentTime.getTime() / 1000)}</p>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-200">
                <h3 className="text-sm font-semibold text-purple-800 mb-1">Timestamp (ms)</h3>
                <p className="text-lg font-mono text-purple-900">{currentTime.getTime()}</p>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-teal-50 rounded-xl p-4 border border-green-200">
                <h3 className="text-sm font-semibold text-green-800 mb-1">ISO 8601</h3>
                <p className="text-sm font-mono text-green-900">{currentTime.toISOString()}</p>
              </div>
              <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-xl p-4 border border-orange-200">
                <h3 className="text-sm font-semibold text-orange-800 mb-1">Local Time</h3>
                <p className="text-sm font-mono text-orange-900">{currentTime.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            {/* Unix Timestamp Section */}
            <div className="glass-effect rounded-2xl p-8 card-hover animate-slide-up">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Unix Timestamp</h2>
              </div>
              <p className="text-sm text-gray-600 mb-4">Supports Unix timestamps in seconds or milliseconds</p>
              <div className="relative">
                <input
                  type="text"
                  value={formatted.timestamp}
                  onChange={(e) => {
                    updateMasterDate(e.target.value, 'timestamp');
                  }}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all duration-200 text-gray-700"
                  placeholder="Enter timestamp"
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                  </svg>
                </div>
              </div>
            </div>

            {/* ISO 8601 Section */}
            <div className="glass-effect rounded-2xl p-8 card-hover animate-slide-up" style={{ animationDelay: '0.1s' }}>
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-teal-600 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">ISO 8601</h2>
              </div>
              <p className="text-sm text-gray-600 mb-4">Format: 1970-01-01T00:00:00.000Z or 1970-01-01T00:00:00.000+00:00</p>
              <div className="relative">
                <input
                  type="text"
                  value={formatted.iso8601}
                  onChange={(e) => {
                    updateMasterDate(e.target.value, 'iso8601');
                  }}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 transition-all duration-200 text-gray-700"
                  placeholder="Enter ISO 8601 format"
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            {/* UTC Section */}
            <div className="glass-effect rounded-2xl p-8 card-hover animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">UTC</h2>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Date</label>
                  <input
                    type="date"
                    value={formatted.utcDate}
                    onChange={(e) => handleUtcFieldChange('date', e.target.value)}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all duration-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Time</label>
                  <input
                    type="time"
                    value={formatted.utcTime}
                    onChange={(e) => handleUtcFieldChange('time', e.target.value)}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all duration-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Seconds</label>
                  <input
                    type="text"
                    value={formatted.utcSeconds}
                    onChange={(e) => handleUtcFieldChange('seconds', e.target.value)}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all duration-200"
                    placeholder="0-59"
                  />
                </div>
              </div>
            </div>

            {/* Local Time Section */}
            <div className="glass-effect rounded-2xl p-8 card-hover animate-slide-up" style={{ animationDelay: '0.3s' }}>
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Your Time Zone</h2>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Date</label>
                  <input
                    type="date"
                    value={formatted.localDate}
                    onChange={(e) => handleLocalFieldChange('date', e.target.value)}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-all duration-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Time</label>
                  <input
                    type="time"
                    value={formatted.localTime}
                    onChange={(e) => handleLocalFieldChange('time', e.target.value)}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-all duration-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Seconds</label>
                  <input
                    type="text"
                    value={formatted.localSeconds}
                    onChange={(e) => handleLocalFieldChange('seconds', e.target.value)}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-all duration-200"
                    placeholder="0-59"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Results Section */}
          {result && (
            <div className="glass-effect rounded-2xl p-8 mb-8 animate-slide-up">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Conversion Results</h2>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Basic Formats */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-sm font-semibold text-blue-800">Unix Timestamp</h3>
                    <button
                      onClick={() => copyToClipboard(result.timestamp.toString(), 'Unix Timestamp')}
                      className="text-blue-600 hover:text-blue-800 transition-colors p-1 rounded hover:bg-blue-100"
                      title="Copy"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-lg font-mono text-blue-900 break-all">{result.timestamp}</p>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-sm font-semibold text-purple-800">Timestamp (ms)</h3>
                    <button
                      onClick={() => copyToClipboard(result.timestampMs.toString(), 'Timestamp (ms)')}
                      className="text-purple-600 hover:text-purple-800 transition-colors p-1 rounded hover:bg-purple-100"
                      title="Copy"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-lg font-mono text-purple-900 break-all">{result.timestampMs}</p>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-teal-50 rounded-xl p-4 border border-green-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-sm font-semibold text-green-800">ISO 8601</h3>
                    <button
                      onClick={() => copyToClipboard(result.iso8601, 'ISO 8601')}
                      className="text-green-600 hover:text-green-800 transition-colors p-1 rounded hover:bg-green-100"
                      title="Copy"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-sm font-mono text-green-900 break-all">{result.iso8601}</p>
                </div>

                {/* Database Formats */}
                <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-xl p-4 border border-orange-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-sm font-semibold text-orange-800">PostgreSQL</h3>
                    <button
                      onClick={() => copyToClipboard(result.postgresTimestamp, 'PostgreSQL Timestamp')}
                      className="text-orange-600 hover:text-orange-800 transition-colors p-1 rounded hover:bg-orange-100"
                      title="Copy"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-sm font-mono text-orange-900 break-all">{result.postgresTimestamp}</p>
                </div>

                <div className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-xl p-4 border border-cyan-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-sm font-semibold text-cyan-800">MySQL DATETIME</h3>
                    <button
                      onClick={() => copyToClipboard(result.mysqlDatetime, 'MySQL DATETIME')}
                      className="text-cyan-600 hover:text-cyan-800 transition-colors p-1 rounded hover:bg-cyan-100"
                      title="Copy"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-sm font-mono text-cyan-900 break-all">{result.mysqlDatetime}</p>
                </div>

                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-4 border border-indigo-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-sm font-semibold text-indigo-800">MySQL DATE</h3>
                    <button
                      onClick={() => copyToClipboard(result.mysqlDate, 'MySQL DATE')}
                      className="text-indigo-600 hover:text-indigo-800 transition-colors p-1 rounded hover:bg-indigo-100"
                      title="Copy"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-sm font-mono text-indigo-900 break-all">{result.mysqlDate}</p>
                </div>



                <div className="bg-gradient-to-br from-purple-50 to-violet-50 rounded-xl p-4 border border-purple-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-sm font-semibold text-purple-800">PHP DateTime</h3>
                    <button
                      onClick={() => copyToClipboard(result.phpDateTime, 'PHP DateTime')}
                      className="text-purple-600 hover:text-purple-800 transition-colors p-1 rounded hover:bg-purple-100"
                      title="Copy"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-sm font-mono text-purple-900 break-all">{result.phpDateTime}</p>
                </div>







                <div className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-xl p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-sm font-semibold text-gray-800">Date Time (UTC)</h3>
                    <button
                      onClick={() => copyToClipboard(result.dateTimeUTC, 'Date Time (UTC)')}
                      className="text-gray-600 hover:text-gray-800 transition-colors p-1 rounded hover:bg-gray-100"
                      title="Copy"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-sm font-mono text-gray-900 break-all">{result.dateTimeUTC}</p>
                </div>

                <div className="bg-gradient-to-br from-slate-50 to-gray-50 rounded-xl p-4 border border-slate-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-sm font-semibold text-slate-800">Date Time (Local)</h3>
                    <button
                      onClick={() => copyToClipboard(result.dateTimeLocal, 'Date Time (Local)')}
                      className="text-slate-600 hover:text-slate-800 transition-colors p-1 rounded hover:bg-slate-100"
                      title="Copy"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-sm font-mono text-slate-900 break-all">{result.dateTimeLocal}</p>
                </div>
              </div>
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-8">
            {/* Time Reference Section */}
            <div className="glass-effect rounded-2xl p-8">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Time Reference</h2>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-cyan-50 rounded-lg border border-cyan-200">
                  <span className="font-medium text-cyan-900">1 hour</span>
                  <span className="font-mono text-cyan-700">3,600 seconds</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <span className="font-medium text-blue-900">1 day</span>
                  <span className="font-mono text-blue-700">86,400 seconds</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-indigo-50 rounded-lg border border-indigo-200">
                  <span className="font-medium text-indigo-900">1 week</span>
                  <span className="font-mono text-indigo-700">604,800 seconds</span>
                </div>
              </div>
            </div>

            {/* Resources Section */}
            <div className="glass-effect rounded-2xl p-8">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-800 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Resources</h2>
              </div>
              <div className="space-y-4">
                <div className="group cursor-pointer">
                  <h3 className="font-semibold text-gray-800 mb-1 group-hover:text-blue-600 transition-colors">Unix time - Wikipedia</h3>
                  <p className="text-sm text-gray-600 line-clamp-2">Unix time is a system for describing instants in time, defined as the number of seconds since 00:00:00 UTC, Thursday, 1 January 1970.</p>
                </div>
                <div className="group cursor-pointer">
                  <h3 className="font-semibold text-gray-800 mb-1 group-hover:text-blue-600 transition-colors">GMT - Wikipedia</h3>
                  <p className="text-sm text-gray-600 line-clamp-2">Greenwich Mean Time is the mean solar time at the Royal Observatory in Greenwich, London.</p>
                </div>
                <div className="group cursor-pointer">
                  <h3 className="font-semibold text-gray-800 mb-1 group-hover:text-blue-600 transition-colors">ISO 8601 - Wikipedia</h3>
                  <p className="text-sm text-gray-600 line-clamp-2">ISO 8601 is an international standard covering the exchange of date- and time-related data.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
