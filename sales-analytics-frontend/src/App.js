import React, { useState, useEffect, useCallback, useRef } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import axios from 'axios';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const API_URL = 'http://localhost:3001';

function App() {
  // ========== STATE ==========
  const [activeTab, setActiveTab] = useState(() => {
    const saved = localStorage.getItem('activeTab');
    return saved || 'dashboard';
  });

  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved === 'true';
  });

  const [alertEmail, setAlertEmail] = useState(() => {
    return localStorage.getItem('alertEmail') || '';
  });
  const [alertThreshold, setAlertThreshold] = useState(() => {
    const saved = localStorage.getItem('alertThreshold');
    return saved ? parseInt(saved) : 1000;
  });
  const [alertSubscribed, setAlertSubscribed] = useState(() => {
    return localStorage.getItem('alertSubscribed') === 'true';
  });

  const [crossFilters, setCrossFilters] = useState({
    category: null,
    region: null,
    salesperson: null
  });

  const [tableSearch, setTableSearch] = useState('');
  const [tableSortBy, setTableSortBy] = useState('SaleDate');
  const [tableSortOrder, setTableSortOrder] = useState('desc');
  const [rowsPerPageSelect, setRowsPerPageSelect] = useState(10);
  const [chartType, setChartType] = useState('line');

  const [startDate, setStartDate] = useState(() => {
    const saved = localStorage.getItem('reportConfig_startDate');
    return saved ? new Date(saved) : new Date(2025, 0, 1);
  });
  const [endDate, setEndDate] = useState(() => {
    const saved = localStorage.getItem('reportConfig_endDate');
    return saved ? new Date(saved) : new Date(2026, 4, 7);
  });
  const [excludeReturns, setExcludeReturns] = useState(() => {
    const saved = localStorage.getItem('reportConfig_excludeReturns');
    return saved === 'true';
  });
  const [selectedRegion, setSelectedRegion] = useState(() => {
    return localStorage.getItem('reportConfig_region') || '';
  });
  const [selectedCategory, setSelectedCategory] = useState(() => {
    return localStorage.getItem('reportConfig_category') || '';
  });

  const [savedFilters, setSavedFilters] = useState([]);
  const [bookmarkName, setBookmarkName] = useState('');

  const [compareMode, setCompareMode] = useState(false);
  const [compareStartDate, setCompareStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return date;
  });
  const [compareEndDate, setCompareEndDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return date;
  });
  const [comparisonData, setComparisonData] = useState(null);

  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(false);
  const [refreshRate, setRefreshRate] = useState(60);
  const autoRefreshIntervalRef = useRef(null);

  const [annotations, setAnnotations] = useState(() => {
    const saved = localStorage.getItem('chartAnnotations');
    return saved ? JSON.parse(saved) : [];
  });
  const [showAnnotationModal, setShowAnnotationModal] = useState(false);
  const [newAnnotation, setNewAnnotation] = useState({ date: '', text: '', color: '#ff7300' });

  const [drillDetailData, setDrillDetailData] = useState([]);
  const [showDrillDetail, setShowDrillDetail] = useState(false);
  const [drillDetailTitle, setDrillDetailTitle] = useState('');

  const [sales, setSales] = useState([]);
  const [kpi, setKpi] = useState(null);
  const [salesByCategory, setSalesByCategory] = useState([]);
  const [salesByRegion, setSalesByRegion] = useState([]);
  const [salesByChannel, setSalesByChannel] = useState([]);
  const [salesByPayment, setSalesByPayment] = useState([]);
  const [salesBySalesperson, setSalesBySalesperson] = useState([]);
  const [salesByDayOfWeek, setSalesByDayOfWeek] = useState([]);
  const [salesByHour, setSalesByHour] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [bottomProducts, setBottomProducts] = useState([]);
  const [inventoryTurnover, setInventoryTurnover] = useState([]);
  const [customerSegmentsNew, setCustomerSegmentsNew] = useState([]);
  const [customerSegmentsValue, setCustomerSegmentsValue] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [ytdData, setYtdData] = useState({});
  const [mtdData, setMtdData] = useState({});
  const [qtdData, setQtdData] = useState({});
  const [grossNetData, setGrossNetData] = useState({});
  
  const [forecastData, setForecastData] = useState(null);
  const [lowStockAlerts, setLowStockAlerts] = useState(null);
  const [seasonalData, setSeasonalData] = useState(null);
  const [simulationData, setSimulationData] = useState(null);
  const [showForecast, setShowForecast] = useState(false);
  const [showLowStock, setShowLowStock] = useState(false);
  const [showSeasonal, setShowSeasonal] = useState(false);
  const [showSimulation, setShowSimulation] = useState(false);
  const [priceChangePercent, setPriceChangePercent] = useState(10);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [drillData, setDrillData] = useState([]);
  const [showDrill, setShowDrill] = useState(false);
  const [drillTitle, setDrillTitle] = useState('');
  const [yoyData, setYoyData] = useState(null);
  const [wowData, setWowData] = useState(null);
  const [runningTotalData, setRunningTotalData] = useState([]);
  const [movingAverageData, setMovingAverageData] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [showAnomalyAlert, setShowAnomalyAlert] = useState(false);
  const [goalProgress, setGoalProgress] = useState({ achieved: 0, target: 50000, percentage: 0 });
  const [lastRefresh, setLastRefresh] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('checking');
  const [demoMode, setDemoMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [currentPageNum, setCurrentPageNum] = useState(1);

  useEffect(() => {
    localStorage.setItem('darkMode', darkMode);
    if (darkMode) {
      document.body.classList.add('bg-dark', 'text-white');
      document.body.style.backgroundColor = '#1a1a2e';
    } else {
      document.body.classList.remove('bg-dark', 'text-white');
      document.body.style.backgroundColor = '';
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('alertEmail', alertEmail);
    localStorage.setItem('alertThreshold', alertThreshold);
    localStorage.setItem('alertSubscribed', alertSubscribed);
  }, [alertEmail, alertThreshold, alertSubscribed]);

  useEffect(() => {
    if (alertSubscribed && kpi?.TotalRevenue && kpi.TotalRevenue < alertThreshold) {
      console.log(`🔔 ALERT: Revenue $${kpi.TotalRevenue} is below threshold $${alertThreshold}`);
    }
  }, [kpi, alertSubscribed, alertThreshold]);

  const generatePDF = async () => {
    const element = document.getElementById('pdf-report-area');
    if (!element) {
      alert('Report area not found');
      return;
    }
    try {
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('landscape', 'mm', 'a4');
      const imgWidth = 280;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
      pdf.save(`sales_report_${new Date().toISOString().slice(0, 10)}.pdf`);
      alert('✅ PDF Report generated successfully!');
    } catch (error) {
      console.error('PDF generation failed:', error);
      alert('Failed to generate PDF');
    }
  };

  const subscribeToAlerts = () => {
    if (!alertEmail) {
      alert('Please enter an email address');
      return;
    }
    setAlertSubscribed(true);
    alert(`✅ Mock Alert: You will receive email notifications at ${alertEmail} when revenue drops below $${alertThreshold}`);
  };

  const unsubscribeFromAlerts = () => {
    setAlertSubscribed(false);
    alert('✅ Unsubscribed from alerts');
  };

  const datePresets = [
    { label: 'Last 7 Days', getDates: () => {
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 7);
      return { start, end };
    }},
    { label: 'Last 30 Days', getDates: () => {
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 30);
      return { start, end };
    }},
    { label: 'This Month', getDates: () => {
      const start = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const end = new Date();
      return { start, end };
    }},
    { label: 'Last Month', getDates: () => {
      const start = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
      const end = new Date(new Date().getFullYear(), new Date().getMonth(), 0);
      return { start, end };
    }},
    { label: 'This Quarter', getDates: () => {
      const quarter = Math.floor(new Date().getMonth() / 3);
      const start = new Date(new Date().getFullYear(), quarter * 3, 1);
      const end = new Date();
      return { start, end };
    }}
  ];

  const applyDatePreset = (preset) => {
    const { start, end } = preset.getDates();
    setStartDate(start);
    setEndDate(end);
  };

  const getFilterParams = () => {
    const start = startDate.toISOString().split('T')[0];
    const end = endDate.toISOString().split('T')[0];
    let params = `startDate=${start}&endDate=${end}`;
    if (excludeReturns) params += '&excludeReturns=true';
    if (selectedRegion) params += `&region=${selectedRegion}`;
    if (selectedCategory) params += `&category=${selectedCategory}`;
    return params;
  };

  useEffect(() => {
    if (autoRefreshEnabled) {
      autoRefreshIntervalRef.current = setInterval(() => {
        fetchAllData();
        if (compareMode) fetchComparisonData();
      }, refreshRate * 1000);
      return () => clearInterval(autoRefreshIntervalRef.current);
    } else if (autoRefreshIntervalRef.current) {
      clearInterval(autoRefreshIntervalRef.current);
    }
  }, [autoRefreshEnabled, refreshRate]);

  useEffect(() => {
    const saved = localStorage.getItem('savedFilters');
    if (saved) setSavedFilters(JSON.parse(saved));
  }, []);

  const saveCurrentFilters = () => {
    if (!bookmarkName) {
      alert('Please enter a name for this bookmark');
      return;
    }
    const newBookmark = {
      id: Date.now(),
      name: bookmarkName,
      createdAt: new Date().toISOString(),
      filters: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        selectedRegion,
        selectedCategory,
        excludeReturns
      }
    };
    const updated = [...savedFilters, newBookmark];
    setSavedFilters(updated);
    localStorage.setItem('savedFilters', JSON.stringify(updated));
    setBookmarkName('');
    alert('✅ Bookmark saved!');
  };

  const loadBookmark = (bookmark) => {
    setStartDate(new Date(bookmark.filters.startDate));
    setEndDate(new Date(bookmark.filters.endDate));
    setSelectedRegion(bookmark.filters.selectedRegion);
    setSelectedCategory(bookmark.filters.selectedCategory);
    setExcludeReturns(bookmark.filters.excludeReturns);
    alert(`📚 Loaded: ${bookmark.name}`);
  };

  const deleteBookmark = (id) => {
    const updated = savedFilters.filter(b => b.id !== id);
    setSavedFilters(updated);
    localStorage.setItem('savedFilters', JSON.stringify(updated));
  };

  const fetchComparisonData = useCallback(async () => {
    if (!compareMode) return;
    try {
      const start = compareStartDate.toISOString().split('T')[0];
      const end = compareEndDate.toISOString().split('T')[0];
      const params = `startDate=${start}&endDate=${end}`;
      const res = await axios.get(`${API_URL}/sales?${params}`);
      const totalRevenue = res.data.reduce((sum, s) => sum + s.TotalAmount, 0);
      const totalSales = res.data.length;
      const avgOrderValue = totalSales > 0 ? totalRevenue / totalSales : 0;
      setComparisonData({ totalRevenue, totalSales, avgOrderValue, count: res.data.length });
    } catch (error) {
      console.error('Comparison data error:', error);
    }
  }, [compareMode, compareStartDate, compareEndDate]);

  useEffect(() => {
    if (compareMode) fetchComparisonData();
  }, [compareMode, compareStartDate, compareEndDate, fetchComparisonData]);

  const saveAnnotation = () => {
    if (!newAnnotation.date || !newAnnotation.text) {
      alert('Please enter date and text');
      return;
    }
    const updated = [...annotations, { ...newAnnotation, id: Date.now() }];
    setAnnotations(updated);
    localStorage.setItem('chartAnnotations', JSON.stringify(updated));
    setShowAnnotationModal(false);
    setNewAnnotation({ date: '', text: '', color: '#ff7300' });
  };

  const deleteAnnotation = (id) => {
    const updated = annotations.filter(a => a.id !== id);
    setAnnotations(updated);
    localStorage.setItem('chartAnnotations', JSON.stringify(updated));
  };

  const handleDrillToDetail = (data, title) => {
    setDrillDetailData(data);
    setDrillDetailTitle(title);
    setShowDrillDetail(true);
  };

  const handleInventoryDrillDown = async (category) => {
    try {
      const res = await axios.get(`${API_URL}/products-by-category?category=${category}`);
      setDrillData(res.data);
      setDrillTitle(`${category} Category - Product Details`);
      setShowDrill(true);
    } catch (error) {
      console.error('Drill down error:', error);
      alert('Failed to load product details');
    }
  };

  const updateURLParams = useCallback(() => {
    const params = new URLSearchParams();
    params.set('start', startDate.toISOString().split('T')[0]);
    params.set('end', endDate.toISOString().split('T')[0]);
    if (selectedRegion) params.set('region', selectedRegion);
    if (selectedCategory) params.set('category', selectedCategory);
    if (excludeReturns) params.set('excludeReturns', 'true');
    if (activeTab !== 'dashboard') params.set('tab', activeTab);
    window.history.replaceState({}, '', `${window.location.pathname}?${params}`);
  }, [startDate, endDate, selectedRegion, selectedCategory, excludeReturns, activeTab]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlStart = params.get('start');
    const urlEnd = params.get('end');
    const urlRegion = params.get('region');
    const urlCategory = params.get('category');
    const urlExclude = params.get('excludeReturns');
    const urlTab = params.get('tab');
    if (urlStart) setStartDate(new Date(urlStart));
    if (urlEnd) setEndDate(new Date(urlEnd));
    if (urlRegion) setSelectedRegion(urlRegion);
    if (urlCategory) setSelectedCategory(urlCategory);
    if (urlExclude === 'true') setExcludeReturns(true);
    if (urlTab) setActiveTab(urlTab);
  }, []);

  useEffect(() => {
    updateURLParams();
  }, [updateURLParams]);

  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  const exportChartAsPNG = async (chartId, title) => {
    const element = document.getElementById(chartId);
    if (!element) {
      alert('Chart not found');
      return;
    }
    try {
      const canvas = await html2canvas(element);
      const link = document.createElement('a');
      link.download = `${title}_${new Date().toISOString().slice(0, 19)}.png`;
      link.href = canvas.toDataURL();
      link.click();
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export chart');
    }
  };

  const applyCrossFilters = (data) => {
    let filtered = [...data];
    if (crossFilters.category) {
      filtered = filtered.filter(item => item.Category === crossFilters.category);
    }
    if (crossFilters.region) {
      filtered = filtered.filter(item => item.Region === crossFilters.region);
    }
    if (crossFilters.salesperson) {
      filtered = filtered.filter(item => item.Salesperson === crossFilters.salesperson);
    }
    return filtered;
  };

  const clearCrossFilters = () => {
    setCrossFilters({ category: null, region: null, salesperson: null });
  };

  const handleCategoryClick = (category) => {
    setCrossFilters(prev => ({
      ...prev,
      category: prev.category === category ? null : category
    }));
  };

  const handleRegionClick = (region) => {
    setCrossFilters(prev => ({
      ...prev,
      region: prev.region === region ? null : region
    }));
  };

  const getSortedAndFilteredSales = () => {
    let filtered = [...sales];
    if (tableSearch) {
      filtered = filtered.filter(s =>
        s.CustomerName?.toLowerCase().includes(tableSearch.toLowerCase()) ||
        s.ProductName?.toLowerCase().includes(tableSearch.toLowerCase())
      );
    }
    filtered = applyCrossFilters(filtered);
    filtered.sort((a, b) => {
      let aVal = a[tableSortBy];
      let bVal = b[tableSortBy];
      if (tableSortBy === 'SaleDate') {
        aVal = new Date(aVal);
        bVal = new Date(bVal);
      }
      if (aVal < bVal) return tableSortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return tableSortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return filtered;
  };

  const handleSort = (column) => {
    if (tableSortBy === column) {
      setTableSortOrder(tableSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setTableSortBy(column);
      setTableSortOrder('asc');
    }
  };

  const getSortIcon = (column) => {
    if (tableSortBy !== column) return '↕️';
    return tableSortOrder === 'asc' ? '↑' : '↓';
  };

  const computeAdditionalMetrics = (salesData) => {
    if (!salesData || salesData.length === 0) return;
    const sorted = [...salesData].sort((a, b) => new Date(a.SaleDate) - new Date(b.SaleDate));
    let cum = 0;
    const running = sorted.map(s => {
      cum += s.TotalAmount;
      return { date: new Date(s.SaleDate).toLocaleDateString(), cumulativeRevenue: cum };
    });
    setRunningTotalData(running);
    const movingAvg = [];
    for (let i = 6; i < sorted.length; i++) {
      let sum = 0;
      for (let j = i - 6; j <= i; j++) sum += sorted[j].TotalAmount;
      movingAvg.push({ date: new Date(sorted[i].SaleDate).toLocaleDateString(), movingAverage: sum / 7 });
    }
    setMovingAverageData(movingAvg);
    const revenues = sorted.map(s => s.TotalAmount);
    const mean = revenues.reduce((a, b) => a + b, 0) / revenues.length;
    const variance = revenues.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / revenues.length;
    const stdDev = Math.sqrt(variance);
    const anomaliesFound = sorted.filter(s => Math.abs(s.TotalAmount - mean) > 2 * stdDev);
    setAnomalies(anomaliesFound);
    setShowAnomalyAlert(anomaliesFound.length > 0);
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const prevYear = currentYear - 1;
    const currentPeriodRevenue = sorted
      .filter(s => new Date(s.SaleDate).getMonth() + 1 === currentMonth && new Date(s.SaleDate).getFullYear() === currentYear)
      .reduce((s, v) => s + v.TotalAmount, 0);
    const prevPeriodRevenue = sorted
      .filter(s => new Date(s.SaleDate).getMonth() + 1 === currentMonth && new Date(s.SaleDate).getFullYear() === prevYear)
      .reduce((s, v) => s + v.TotalAmount, 0);
    setYoyData({
      current: currentPeriodRevenue,
      previous: prevPeriodRevenue,
      change: currentPeriodRevenue - prevPeriodRevenue,
      percent: prevPeriodRevenue ? ((currentPeriodRevenue - prevPeriodRevenue) / prevPeriodRevenue * 100).toFixed(1) : 0
    });
    const today = new Date();
    const last7Days = sorted.filter(s => (today - new Date(s.SaleDate)) / 86400000 <= 7).reduce((s, v) => s + v.TotalAmount, 0);
    const prev7Days = sorted.filter(s => {
      const diff = (today - new Date(s.SaleDate)) / 86400000;
      return diff > 7 && diff <= 14;
    }).reduce((s, v) => s + v.TotalAmount, 0);
    setWowData({
      current: last7Days,
      previous: prev7Days,
      change: last7Days - prev7Days,
      percent: prev7Days ? ((last7Days - prev7Days) / prev7Days * 100).toFixed(1) : 0
    });
    const currentMonthRevenue = sorted
      .filter(s => new Date(s.SaleDate).getMonth() === new Date().getMonth())
      .reduce((s, v) => s + v.TotalAmount, 0);
    setGoalProgress({
      achieved: currentMonthRevenue,
      target: 50000,
      percentage: Math.min(100, (currentMonthRevenue / 50000) * 100)
    });
  };

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    setConnectionStatus('checking');
    try {
      const params = getFilterParams();
      const [salesRes, kpiRes, categoryRes, regionRes, channelRes, paymentRes, personRes,
             dayRes, hourRes, productRes, inventoryRes, customerValueRes,
             ytdRes, mtdRes, qtdRes, grossNetRes] = await Promise.all([
        axios.get(`${API_URL}/sales?${params}`),
        axios.get(`${API_URL}/kpi?${params}`),
        axios.get(`${API_URL}/sales-by-category?${params}`),
        axios.get(`${API_URL}/sales-by-region?${params}`),
        axios.get(`${API_URL}/sales-by-channel?${params}`),
        axios.get(`${API_URL}/sales-by-payment?${params}`),
        axios.get(`${API_URL}/sales-by-salesperson?${params}`),
        axios.get(`${API_URL}/sales-by-dayofweek?${params}`),
        axios.get(`${API_URL}/sales-by-hour?${params}`),
        axios.get(`${API_URL}/product-performance?${params}`),
        axios.get(`${API_URL}/inventory-turnover?${params}`),
        axios.get(`${API_URL}/sales-by-customer-segment?${params}`),
        axios.get(`${API_URL}/ytd-sales`),
        axios.get(`${API_URL}/mtd-sales`),
        axios.get(`${API_URL}/qtd-sales`),
        axios.get(`${API_URL}/gross-net-revenue`)
      ]);
      setSales(salesRes.data);
      setKpi(kpiRes.data);
      setSalesByCategory(categoryRes.data);
      setSalesByRegion(regionRes.data);
      setSalesByChannel(channelRes.data);
      setSalesByPayment(paymentRes.data);
      setSalesBySalesperson(personRes.data);
      setSalesByDayOfWeek(dayRes.data);
      setSalesByHour(hourRes.data);
      setTopProducts(productRes.data.top10 || []);
      setBottomProducts(productRes.data.bottom10 || []);
      setInventoryTurnover(inventoryRes.data.categoryAverages || []);
      setCustomerSegmentsNew(customerValueRes.data.newVsReturning || []);
      setCustomerSegmentsValue(customerValueRes.data.highVsLowValue || []);
      setYtdData(ytdRes.data);
      setMtdData(mtdRes.data);
      setQtdData(qtdRes.data);
      setGrossNetData(grossNetRes.data);
      computeAdditionalMetrics(salesRes.data);
      setConnectionStatus('connected');
      setDemoMode(false);
      setLastRefresh(new Date());
      setLoading(false);
    } catch (error) {
      console.error('Fetch error:', error);
      setConnectionStatus('error');
      setErrorMessage(`⚠️ Failed to connect to backend. ${error.message}`);
      setDemoMode(true);
      setLoading(false);
    }
  }, [startDate, endDate, excludeReturns, selectedRegion, selectedCategory]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleRefresh = () => fetchAllData();

  const exportToCSV = () => {
    const filteredSales = getSortedAndFilteredSales();
    const headers = ['Date', 'Customer', 'Product', 'Quantity', 'Total Amount'];
    const rows = filteredSales.map(s => [
      new Date(s.SaleDate).toLocaleDateString(),
      s.CustomerName,
      s.ProductName,
      s.Quantity,
      s.TotalAmount
    ]);
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales_export_${new Date().toISOString().slice(0, 19)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const mockEmailReport = () => {
    alert('📧 Mock email report: In a real system, this would send a daily/weekly summary to your inbox.\n\nFilters saved: ' + getFilterParams());
  };

  const saveReportConfig = () => {
    localStorage.setItem('reportConfig_startDate', startDate.toISOString());
    localStorage.setItem('reportConfig_endDate', endDate.toISOString());
    localStorage.setItem('reportConfig_excludeReturns', excludeReturns);
    localStorage.setItem('reportConfig_region', selectedRegion);
    localStorage.setItem('reportConfig_category', selectedCategory);
    alert('✅ Report configuration saved! It will be loaded next time you open the dashboard.');
  };

  const printDashboard = () => window.print();

  const fetchForecast = async () => {
    const params = getFilterParams();
    const res = await axios.get(`${API_URL}/forecast?${params}`);
    setForecastData(res.data);
    setShowForecast(true);
  };

  const fetchLowStockAlerts = async () => {
    const params = getFilterParams();
    const res = await axios.get(`${API_URL}/low-stock-alerts?${params}`);
    setLowStockAlerts(res.data);
    setShowLowStock(true);
  };

  const fetchSeasonalAnalysis = async () => {
    const params = getFilterParams();
    const res = await axios.get(`${API_URL}/seasonal-analysis?${params}`);
    setSeasonalData(res.data);
    setShowSeasonal(true);
  };

  const fetchSimulation = async () => {
    const params = getFilterParams();
    const res = await axios.get(`${API_URL}/what-if-simulation?priceChangePercent=${priceChangePercent}&${params}`);
    setSimulationData(res.data);
    setShowSimulation(true);
  };

  const handleSearch = async (term) => {
    setSearchTerm(term);
    if (term.length > 1) {
      const res = await axios.get(`${API_URL}/search-products?query=${term}`);
      setSearchResults(res.data);
    } else {
      setSearchResults([]);
    }
  };

  const handleDrillRegion = async (region) => {
    const res = await axios.get(`${API_URL}/cities-by-region?region=${region}`);
    setDrillData(res.data);
    setDrillTitle(`Cities in ${region} Region`);
    setShowDrill(true);
  };

  const filteredAndSortedSales = getSortedAndFilteredSales();
  const indexOfLastRow = currentPageNum * rowsPerPageSelect;
  const indexOfFirstRow = indexOfLastRow - rowsPerPageSelect;
  const currentSales = filteredAndSortedSales.slice(indexOfFirstRow, indexOfLastRow);
  const totalPages = Math.ceil(filteredAndSortedSales.length / rowsPerPageSelect);
  const paginate = (pageNumber) => setCurrentPageNum(pageNumber);

  const statusBadge = () => {
    switch (connectionStatus) {
      case 'connected': return <span className="badge bg-success">🟢 Connected</span>;
      case 'error': return <span className="badge bg-danger">🔴 Connection Error</span>;
      default: return <span className="badge bg-warning">🟡 Checking...</span>;
    }
  };

  const dualAxisData = applyCrossFilters(sales).reduce((acc, sale) => {
    const date = new Date(sale.SaleDate).toLocaleDateString();
    const existing = acc.find(i => i.date === date);
    if (existing) {
      existing.revenue += sale.TotalAmount;
      existing.units += sale.Quantity;
    } else {
      acc.push({ date, revenue: sale.TotalAmount, units: sale.Quantity });
    }
    return acc;
  }, []).slice(-30);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];
  const REGION_COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4'];
  const CHART_COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300'];
  const maxRevenue = salesByDayOfWeek.length > 0 ? Math.max(...salesByDayOfWeek.map(d => d.TotalRevenue)) : 1;

  const tabs = [
    { id: 'dashboard', name: '📊 Dashboard' },
    { id: 'products', name: '🏷️ Products' },
    { id: 'customers', name: '👥 Customers' },
    { id: 'regions', name: '🌍 Regions' },
    { id: 'time', name: '⏰ Time Analysis' },
    { id: 'inventory', name: '📦 Inventory' },
    { id: 'forecast', name: '🔮 Forecast' },
    { id: 'reports', name: '📄 Reports' }
  ];

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );
  }

  // ========== RENDER FUNCTIONS ==========

  const renderDashboard = () => (
    <div id="pdf-report-area">
      {(crossFilters.category || crossFilters.region) && (
        <div className="alert alert-info mb-3">
          <strong>🔍 Active Filters:</strong>
          {crossFilters.category && <span className="badge bg-primary me-2 ms-2">Category: {crossFilters.category}</span>}
          {crossFilters.region && <span className="badge bg-primary me-2">Region: {crossFilters.region}</span>}
          <button className="btn btn-sm btn-outline-secondary ms-2" onClick={clearCrossFilters}>Clear All</button>
        </div>
      )}

      <div className="row mb-4">
        <div className="col-md-3 mb-2"><div className="card bg-primary text-white shadow"><div className="card-body"><h6>Total Sales</h6><h3>{kpi?.TotalSales || 0}</h3></div></div></div>
        <div className="col-md-3 mb-2"><div className="card bg-success text-white shadow"><div className="card-body"><h6>Total Revenue</h6><h3>${(kpi?.TotalRevenue || 0).toLocaleString()}</h3></div></div></div>
        <div className="col-md-3 mb-2"><div className="card bg-info text-white shadow"><div className="card-body"><h6>Avg Order Value</h6><h3>${(kpi?.AvgOrderValue || 0).toLocaleString()}</h3></div></div></div>
        <div className="col-md-3 mb-2"><div className="card bg-warning text-white shadow"><div className="card-body"><h6>Unique Customers</h6><h3>{kpi?.UniqueCustomers || 0}</h3></div></div></div>
      </div>

      <div className="card shadow mb-4" id="dashboard-chart">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="mb-0">📈 Revenue vs Units Sold (Last 30 Days)</h5>
            <div>
              <div className="btn-group me-2" role="group">
                <button
                  className={`btn btn-sm ${chartType === 'line' ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setChartType('line')}
                  title="Line Chart View"
                >
                  📈 Line Chart
                </button>
                <button
                  className={`btn btn-sm ${chartType === 'bar' ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setChartType('bar')}
                  title="Bar Chart View"
                >
                  📊 Bar Chart
                </button>
              </div>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => exportChartAsPNG('dashboard-chart', 'Dashboard_Chart')}>📸 Export as PNG</button>
            </div>
          </div>

          {chartType === 'line' ? (
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={dualAxisData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis yAxisId="left" label={{ value: 'Revenue ($)', angle: -90, position: 'insideLeft' }} />
                <YAxis yAxisId="right" orientation="right" label={{ value: 'Units Sold', angle: 90, position: 'insideRight' }} />
                <Tooltip formatter={(value, name) => name === 'revenue' ? `$${value?.toLocaleString()}` : `${value} units`} />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="revenue" stroke="#8884d8" name="Revenue ($)" strokeWidth={2} />
                <Line yAxisId="right" type="monotone" dataKey="units" stroke="#82ca9d" name="Units Sold" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={dualAxisData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis yAxisId="left" label={{ value: 'Revenue ($)', angle: -90, position: 'insideLeft' }} />
                <YAxis yAxisId="right" orientation="right" label={{ value: 'Units Sold', angle: 90, position: 'insideRight' }} />
                <Tooltip formatter={(value, name) => name === 'revenue' ? `$${value?.toLocaleString()}` : `${value} units`} />
                <Legend />
                <Bar yAxisId="left" dataKey="revenue" fill="#8884d8" name="Revenue ($)" />
                <Bar yAxisId="right" dataKey="units" fill="#82ca9d" name="Units Sold" />
              </BarChart>
            </ResponsiveContainer>
          )}

          {annotations.map(ann => (
            <div key={ann.id} className="mt-2">
              <span className="badge" style={{ backgroundColor: ann.color }}>📌 {ann.date}: {ann.text}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card shadow">
        <div className="card-body">
          <h5 className="mb-3">📋 Recent Sales</h5>
          <div className="row mb-3">
            <div className="col-md-4">
              <div className="input-group">
                <span className="input-group-text">🔍</span>
                <input type="text" className="form-control" placeholder="Search..." value={tableSearch} onChange={(e) => setTableSearch(e.target.value)} />
              </div>
            </div>
            <div className="col-md-2">
              <select className="form-select" value={rowsPerPageSelect} onChange={(e) => setRowsPerPageSelect(Number(e.target.value))}>
                <option value={10}>10 rows</option>
                <option value={25}>25 rows</option>
                <option value={50}>50 rows</option>
              </select>
            </div>
          </div>
          <div className="table-responsive">
            <table className="table table-striped table-hover">
              <thead className="table-dark">
                <tr>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleSort('SaleDate')}>Date {getSortIcon('SaleDate')}</th>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleSort('CustomerName')}>Customer {getSortIcon('CustomerName')}</th>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleSort('ProductName')}>Product {getSortIcon('ProductName')}</th>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleSort('TotalAmount')}>Amount {getSortIcon('TotalAmount')}</th>
                </tr>
              </thead>
              <tbody>
                {currentSales.map(s => (
                  <tr key={s.SaleID} onDoubleClick={() => handleDrillToDetail([s], 'Sale Details')}>
                    <td>{new Date(s.SaleDate).toLocaleDateString()}</td>
                    <td>{s.CustomerName}</td>
                    <td>{s.ProductName}</td>
                    <td>${(s.TotalAmount || 0).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <nav>
              <ul className="pagination justify-content-center mt-3">
                <li className={`page-item ${currentPageNum === 1 ? 'disabled' : ''}`}>
                  <button className="page-link" onClick={() => paginate(currentPageNum - 1)}>Previous</button>
                </li>
                {[...Array(Math.min(totalPages, 5)).keys()].map(i => {
                  let pageNum = i + 1;
                  return (
                    <li key={pageNum} className={`page-item ${currentPageNum === pageNum ? 'active' : ''}`}>
                      <button className="page-link" onClick={() => paginate(pageNum)}>{pageNum}</button>
                    </li>
                  );
                })}
                <li className={`page-item ${currentPageNum === totalPages ? 'disabled' : ''}`}>
                  <button className="page-link" onClick={() => paginate(currentPageNum + 1)}>Next</button>
                </li>
              </ul>
            </nav>
          )}
        </div>
      </div>
    </div>
  );

  // ========== RENDER PRODUCTS ==========
  const renderProducts = () => (
    <div className="row">
      <div className="col-md-12 mb-4">
        <div className="card shadow" id="products-chart">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">📊 Sales by Category (Click bars to filter)</h5>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => exportChartAsPNG('products-chart', 'Products_Chart')}>📸 Export as PNG</button>
              <button className="btn btn-sm btn-outline-info" onClick={() => setShowAnnotationModal(true)}>📝 Add Annotation</button>
            </div>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={salesByCategory} onClick={(data) => data && data.activePayload && handleCategoryClick(data.activePayload[0].payload.Category)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="Category" />
                <YAxis />
                <Tooltip formatter={(v) => `$${v?.toLocaleString()}`} />
                <Bar dataKey="TotalRevenue" fill={COLORS[0]} cursor="pointer" />
              </BarChart>
            </ResponsiveContainer>
            <small className="text-muted">💡 Click on any bar to filter all charts by that category</small>
          </div>
        </div>
      </div>
      <div className="col-md-6 mb-4">
        <div className="card shadow h-100">
          <div className="card-body">
            <h5 className="text-success">🏆 Top Products</h5>
            <div className="table-responsive" style={{ maxHeight: '400px' }}>
              <table className="table table-sm">
                <thead className="table-success">
                  <tr><th>#</th><th>Product</th><th>Revenue</th></tr>
                </thead>
                <tbody>
                  {topProducts.slice(0, 10).map((p, i) => (
                    <tr key={i} onDoubleClick={() => handleDrillToDetail([p], `Product: ${p.ProductName}`)}>
                      <td className={darkMode ? 'text-light' : ''}>{i + 1}</td>
                      <td className={darkMode ? 'text-light' : ''}>{p.ProductName}</td>
                      <td className={darkMode ? 'text-light' : ''}>${p.TotalRevenue?.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <div className="col-md-6 mb-4">
        <div className="card shadow h-100">
          <div className="card-body">
            <h5 className="text-danger">📉 Bottom Products</h5>
            <div className="table-responsive" style={{ maxHeight: '400px' }}>
              <table className="table table-sm">
                <thead className="table-danger">
                  <tr><th>#</th><th>Product</th><th>Revenue</th></tr>
                </thead>
                <tbody>
                  {bottomProducts.slice(0, 10).map((p, i) => (
                    <tr key={i} onDoubleClick={() => handleDrillToDetail([p], `Product: ${p.ProductName}`)}>
                      <td className={darkMode ? 'text-light' : ''}>{i + 1}</td>
                      <td className={darkMode ? 'text-light' : ''}>{p.ProductName}</td>
                      <td className={darkMode ? 'text-light' : ''}>${p.TotalRevenue?.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderCustomers = () => (
    <div className="row">
      <div className="col-md-6 mb-4">
        <div className="card shadow h-100" id="customers-chart-1">
          <div className="card-body">
            <h5>👥 New vs Returning Customers</h5>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie 
  data={customerSegmentsNew} 
  cx="50%" 
  cy="50%" 
  outerRadius={100} 
  dataKey="revenue" 
  nameKey="segment" 
  label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
>
                  {customerSegmentsNew.map((e, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => `$${Math.round(v).toLocaleString()}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="col-md-6 mb-4">
        <div className="card shadow h-100" id="customers-chart-2">
          <div className="card-body">
            <h5>💰 High vs Low Value Customers</h5>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie 
  data={customerSegmentsValue} 
  cx="50%" 
  cy="50%" 
  outerRadius={100} 
  dataKey="revenue" 
  nameKey="segment" 
  label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
>
  {customerSegmentsValue.map((e, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
</Pie>
                <Tooltip formatter={(v) => `$${v?.toLocaleString()}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );

  const renderRegions = () => (
    <div className="row">
      <div className="col-md-6 mb-4">
        <div className="card shadow h-100" id="regions-chart">
          <div className="card-body">
            <h5>🗺️ Sales by Region (Click to filter)</h5>
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie data={salesByRegion} cx="50%" cy="50%" outerRadius={100} dataKey="TotalRevenue" nameKey="Region" label onClick={(data) => handleRegionClick(data.Region)} cursor="pointer">
                  {salesByRegion.map((e, i) => <Cell key={i} fill={REGION_COLORS[i % REGION_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => `$${v?.toLocaleString()}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
            <small className="text-muted">💡 Click on any slice to filter all charts by that region</small>
          </div>
        </div>
      </div>
      <div className="col-md-6 mb-4">
        <div className="card shadow h-100">
          <div className="card-body">
            <h5>📊 Regional Revenue Comparison</h5>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={salesByRegion}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="Region" />
                <YAxis />
                <Tooltip formatter={(v) => `$${v?.toLocaleString()}`} />
                <Bar dataKey="TotalRevenue" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );

  const renderTimeAnalysis = () => (
    <>
      <div className="card shadow mb-4" id="time-chart">
        <div className="card-body">
          <h5>📅 Sales by Day of Week (Heatmap)</h5>
          <div className="table-responsive">
            <table className="table table-bordered text-center">
              <thead className="table-dark">
                <tr><th>Day</th><th>Revenue</th><th>Sales</th></tr>
              </thead>
              <tbody>
                {salesByDayOfWeek.map(day => {
                  const intensity = (day.TotalRevenue / maxRevenue) * 255;
                  return (
                    <tr key={day.DayOfWeek} style={{ backgroundColor: `rgb(255, ${255 - intensity}, ${255 - intensity})` }}>
                      <td><strong>{day.DayOfWeek}</strong></td>
                      <td>${day.TotalRevenue?.toLocaleString()}</td>
                      <td>{day.NumberOfSales}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="card shadow">
        <div className="card-body">
          <h5>⏰ Sales by Hour</h5>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={salesByHour}>
              <XAxis dataKey="HourOfDay" />
              <YAxis />
              <Tooltip formatter={(v) => `$${v?.toLocaleString()}`} />
              <Bar dataKey="TotalRevenue" fill="#FF8042" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );

  const renderInventory = () => (
    <>
      <div className="card shadow mb-4">
        <div className="card-body">
          <h5>📦 Inventory Turnover Rate</h5>
          <div className="table-responsive">
            <table className="table table-bordered">
              <thead className="table-primary">
                <tr>
                  <th>Category</th>
                  <th>Turnover Rate</th>
                  <th>Units Sold</th>
                  <th>Stock</th>
                  <th>Performance</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {inventoryTurnover.map(cat => (
                  <tr key={cat.category}>
                    <td className={darkMode ? 'text-light' : ''}>
                      <strong>{cat.category}</strong>
                    </td>
                    <td className={darkMode ? 'text-light' : ''}>
                      <span className="badge bg-primary">{cat.avgTurnoverRate}x</span>
                    </td>
                    <td className={darkMode ? 'text-light' : ''}>{cat.totalUnitsSold}</td>
                    <td className={darkMode ? 'text-light' : ''}>{cat.totalStock}</td>
                    <td className={darkMode ? 'text-light' : ''}>
                      <span className={`badge ${cat.avgTurnoverRate >= 0.15 ? 'bg-success' : cat.avgTurnoverRate < 0.05 ? 'bg-danger' : 'bg-warning'}`}>
                        {cat.avgTurnoverRate >= 0.15 ? 'Excellent' : cat.avgTurnoverRate < 0.05 ? 'Slow' : 'Good'}
                      </span>
                    </td>
                    <td className={darkMode ? 'text-light' : ''}>
                      <button
                        className="btn btn-sm btn-outline-info"
                        onClick={() => handleInventoryDrillDown(cat.category)}
                        title={`View products in ${cat.category}`}
                      >
                        📋 View Products
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <small className="text-muted">💡 Click "View Products" to see detailed items in each category</small>
        </div>
      </div>
      <div className="card shadow">
        <div className="card-body">
          <h5>⚠️ Low Stock Alerts</h5>
          <button className="btn btn-warning" onClick={fetchLowStockAlerts}>Check Low Stock</button>
        </div>
      </div>
    </>
  );

  const renderForecast = () => (
    <div className="row">
      <div className="col-12 mb-4">
        <div className="card shadow">
          <div className="card-body">
            <h5>🔮 Sales Forecast</h5>
            <button className="btn btn-primary me-2" onClick={fetchForecast}>Run Forecast</button>
            <button className="btn btn-info me-2" onClick={fetchSeasonalAnalysis}>Seasonal Analysis</button>
            <div className="input-group w-auto mt-3">
              <input type="number" className="form-control" style={{ width: '80px' }} value={priceChangePercent} onChange={(e) => setPriceChangePercent(e.target.value)} />
              <span className="input-group-text">%</span>
              <button className="btn btn-success" onClick={fetchSimulation}>What-If Simulation</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderReports = () => (
    <div className="row">
      <div className="col-md-6 mb-4">
        <div className="card shadow">
          <div className="card-body">
            <h5>📎 Export Data</h5>
            <button className="btn btn-success w-100 mb-2" onClick={exportToCSV}>Export to CSV</button>
            <button className="btn btn-secondary w-100 mb-2" onClick={printDashboard}>Print / PDF</button>
            <button className="btn btn-primary w-100 mb-2" onClick={generatePDF}>📄 Generate PDF Report</button>
            <button className="btn btn-info w-100 mb-2" onClick={mockEmailReport}>Schedule Email (Mock)</button>
            <button className="btn btn-outline-primary w-100" onClick={saveReportConfig}>Save Configuration</button>
          </div>
        </div>
      </div>
      <div className="col-md-6 mb-4">
        <div className="card shadow">
          <div className="card-body">
            <h5>🎯 YTD & MTD Performance</h5>
            <p>YTD Revenue: <strong>${(ytdData?.YTDRevenue || 0).toLocaleString()}</strong></p>
            <p>MTD Revenue: <strong>${(mtdData?.MTDRevenue || 0).toLocaleString()}</strong></p>
            <p>QTD Revenue: <strong>${(qtdData?.QTDRevenue || 0).toLocaleString()}</strong></p>
            <p>Net Revenue: <strong>${(grossNetData?.netRevenue || 0).toLocaleString()}</strong></p>
          </div>
        </div>
      </div>
      <div className="col-md-12 mt-3">
        <div className="card shadow">
          <div className="card-body">
            <h6>🔔 Alert Subscription (Mock)</h6>
            <div className="row">
              <div className="col-md-4">
                <input type="email" className="form-control" placeholder="Email address" value={alertEmail} onChange={(e) => setAlertEmail(e.target.value)} />
              </div>
              <div className="col-md-3">
                <div className="input-group">
                  <span className="input-group-text">$</span>
                  <input type="number" className="form-control" placeholder="Threshold" value={alertThreshold} onChange={(e) => setAlertThreshold(parseInt(e.target.value) || 0)} />
                </div>
              </div>
              <div className="col-md-5">
                {!alertSubscribed ? (
                  <button className="btn btn-warning w-100" onClick={subscribeToAlerts}>Subscribe to Alerts</button>
                ) : (
                  <button className="btn btn-outline-danger w-100" onClick={unsubscribeFromAlerts}>Unsubscribe</button>
                )}
              </div>
            </div>
            {alertSubscribed && (
              <div className="alert alert-success mt-2 mb-0 small">
                ✅ Active: You will receive alerts when revenue drops below ${alertThreshold}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // ========== MAIN RENDER ==========
  return (
    <div className={`container-fluid py-4 ${darkMode ? 'bg-dark text-white' : ''}`} style={{ minHeight: '100vh' }}>
      <div className="text-center mb-4 d-flex align-items-center justify-content-center gap-3">
  <img src="/logo.png" alt="DataPulse Logo" height="100" width="250" />
  <h1 style={{ 
    fontFamily: "'Poppins', 'Segoe UI', 'Arial', sans-serif",
    fontWeight: '700',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    fontSize: '2.5rem',
    letterSpacing: '-0.5px',
    margin: 0
  }}>
    
  </h1>
</div>

      <div className="row mb-3">
        <div className="col-md-12">
          <div className="card shadow-sm">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div className="d-flex gap-2 flex-wrap">
                  <button className="btn btn-outline-primary" onClick={handleRefresh}>🔄 Refresh Data</button>
                  <div className="align-self-center">{statusBadge()}</div>
                  {demoMode && <span className="badge bg-secondary">📀 Demo Mode</span>}
                  <button className={`btn ${darkMode ? 'btn-light' : 'btn-dark'}`} onClick={() => setDarkMode(!darkMode)}>
                    {darkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
                  </button>
                  <div className="dropdown d-inline-block">
                    <button className="btn btn-outline-secondary dropdown-toggle" data-bs-toggle="dropdown">
                      ⏱️ Auto-refresh {autoRefreshEnabled ? `(${refreshRate}s)` : 'Off'}
                    </button>
                    <ul className="dropdown-menu">
                      <li><button className="dropdown-item" onClick={() => { setAutoRefreshEnabled(true); setRefreshRate(30); }}>Every 30 seconds</button></li>
                      <li><button className="dropdown-item" onClick={() => { setAutoRefreshEnabled(true); setRefreshRate(60); }}>Every 1 minute</button></li>
                      <li><button className="dropdown-item" onClick={() => { setAutoRefreshEnabled(true); setRefreshRate(300); }}>Every 5 minutes</button></li>
                      <li><hr className="dropdown-divider" /></li>
                      <li><button className="dropdown-item text-danger" onClick={() => setAutoRefreshEnabled(false)}>Disable</button></li>
                    </ul>
                  </div>
                  <button className={`btn ${compareMode ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => setCompareMode(!compareMode)}>
                    📊 Compare Periods
                  </button>
                  <button className="btn btn-outline-info" onClick={() => setShowAnnotationModal(true)}>
                    📝 Add Annotation
                  </button>
                </div>
                <div className="text-muted small">Last refresh: {lastRefresh ? lastRefresh.toLocaleTimeString() : 'Never'}</div>
              </div>
              {errorMessage && <div className="alert alert-warning mt-2 mb-0 py-1">{errorMessage}</div>}
            </div>
          </div>
        </div>
      </div>

      {compareMode && (
        <div className="row mb-3">
          <div className="col-md-12">
            <div className="card shadow-sm border-primary">
              <div className="card-body">
                <h6 className="text-primary">📊 Compare Date Ranges</h6>
                <div className="row">
                  <div className="col-md-5">
                    <label className="form-label small">Current Period</label>
                    <div className="d-flex gap-2">
                      <DatePicker selected={startDate} onChange={setStartDate} className="form-control form-control-sm" />
                      <span>to</span>
                      <DatePicker selected={endDate} onChange={setEndDate} className="form-control form-control-sm" />
                    </div>
                  </div>
                  <div className="col-md-5">
                    <label className="form-label small">Comparison Period</label>
                    <div className="d-flex gap-2">
                      <DatePicker selected={compareStartDate} onChange={setCompareStartDate} className="form-control form-control-sm" />
                      <span>to</span>
                      <DatePicker selected={compareEndDate} onChange={setCompareEndDate} className="form-control form-control-sm" />
                    </div>
                  </div>
                  <div className="col-md-2">
                    <label className="form-label small">&nbsp;</label>
                    <div className="alert alert-info p-2 text-center">
                      {comparisonData && (
                        <small>Comparison Revenue: <strong>${comparisonData.totalRevenue?.toLocaleString()}</strong></small>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="row mb-3">
        <div className="col-md-12">
          <div className="card shadow-sm">
            <div className="card-body">
              <div className="row mb-3">
                <div className="col-md-5">
                  <div className="input-group">
                    <input type="text" className="form-control" placeholder="Bookmark name..." value={bookmarkName} onChange={(e) => setBookmarkName(e.target.value)} />
                    <button className="btn btn-primary" onClick={saveCurrentFilters}>💾 Save Current View</button>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="dropdown">
                    <button className="btn btn-outline-secondary dropdown-toggle w-100" data-bs-toggle="dropdown">
                      📚 Load Saved View ({savedFilters.length})
                    </button>
                    <ul className="dropdown-menu w-100" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                      {savedFilters.length === 0 && <li className="dropdown-item text-muted">No saved views</li>}
                      {savedFilters.map(bookmark => (
                        <li key={bookmark.id} className="d-flex justify-content-between align-items-center px-3 py-1">
                          <span className="flex-grow-1" style={{ cursor: 'pointer' }} onClick={() => loadBookmark(bookmark)}>
                            {bookmark.name} <small className="text-muted">({new Date(bookmark.createdAt).toLocaleDateString()})</small>
                          </span>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => deleteBookmark(bookmark.id)}>✕</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="form-check mt-2">
                    <input className="form-check-input" type="checkbox" checked={excludeReturns} onChange={() => setExcludeReturns(!excludeReturns)} />
                    <label className="form-check-label">🚫 Exclude Returns</label>
                  </div>
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label me-2">Quick Date Presets:</label>
                {datePresets.map((preset, idx) => (
                  <button key={idx} className="btn btn-sm btn-outline-secondary me-2 mb-1" onClick={() => applyDatePreset(preset)}>
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="row g-3">
                <div className="col-md-3">
                  <label className="form-label">Start Date</label>
                  <DatePicker selected={startDate} onChange={setStartDate} className="form-control" />
                </div>
                <div className="col-md-3">
                  <label className="form-label">End Date</label>
                  <DatePicker selected={endDate} onChange={setEndDate} className="form-control" />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Region</label>
                  <select className="form-select" value={selectedRegion} onChange={(e) => setSelectedRegion(e.target.value)}>
                    <option value="">All Regions</option>
                    <option value="East">East</option>
                    <option value="West">West</option>
                    <option value="Central">Central</option>
                    <option value="South">South</option>
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label">Category</label>
                  <select className="form-select" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
                    <option value="">All Categories</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Furniture">Furniture</option>
                    <option value="Lighting">Lighting</option>
                  </select>
                </div>
              </div>
              <div className="row mt-3">
                <div className="col-md-6">
                  <div className="input-group">
                    <span className="input-group-text">🔍</span>
                    <input type="text" className="form-control" placeholder="Search products..." value={searchTerm} onChange={(e) => handleSearch(e.target.value)} />
                  </div>
                  {searchResults.length > 0 && (
                    <div className="mt-2">
                      <strong>Results:</strong> {searchResults.slice(0, 5).map(p => <span key={p.ProductID} className="badge bg-info me-1">{p.ProductName}</span>)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ul className="nav nav-tabs mb-4">
        {tabs.map(tab => (
          <li className="nav-item" key={tab.id}>
            <button className={`nav-link ${activeTab === tab.id ? 'active' : ''}`} onClick={() => setActiveTab(tab.id)} style={{ cursor: 'pointer' }}>
              {tab.name}
            </button>
          </li>
        ))}
      </ul>

      <div className="tab-content">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'products' && renderProducts()}
        {activeTab === 'customers' && renderCustomers()}
        {activeTab === 'regions' && renderRegions()}
        {activeTab === 'time' && renderTimeAnalysis()}
        {activeTab === 'inventory' && renderInventory()}
        {activeTab === 'forecast' && renderForecast()}
        {activeTab === 'reports' && renderReports()}
      </div>

      {/* Modals */}
      {showAnnotationModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} onClick={() => setShowAnnotationModal(false)}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header bg-info text-white">
                <h5>📝 Add Chart Annotation</h5>
                <button className="btn-close btn-close-white" onClick={() => setShowAnnotationModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Date</label>
                  <input type="date" className="form-control" value={newAnnotation.date} onChange={(e) => setNewAnnotation({ ...newAnnotation, date: e.target.value })} />
                </div>
                <div className="mb-3">
                  <label className="form-label">Annotation Text</label>
                  <input type="text" className="form-control" placeholder="e.g., Black Friday Sale Started" value={newAnnotation.text} onChange={(e) => setNewAnnotation({ ...newAnnotation, text: e.target.value })} />
                </div>
                <div className="mb-3">
                  <label className="form-label">Color</label>
                  <select className="form-select" value={newAnnotation.color} onChange={(e) => setNewAnnotation({ ...newAnnotation, color: e.target.value })}>
                    <option value="#ff7300">Orange</option>
                    <option value="#ff4444">Red</option>
                    <option value="#44ff44">Green</option>
                    <option value="#4444ff">Blue</option>
                  </select>
                </div>
                {annotations.length > 0 && (
                  <div className="mt-3">
                    <label className="form-label">Existing Annotations</label>
                    <div className="list-group">
                      {annotations.map(ann => (
                        <div key={ann.id} className="list-group-item d-flex justify-content-between align-items-center">
                          <span><span className="badge me-2" style={{ backgroundColor: ann.color }}>📌</span> {ann.date}: {ann.text}</span>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => deleteAnnotation(ann.id)}>Delete</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowAnnotationModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={saveAnnotation}>Save Annotation</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDrillDetail && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} onClick={() => setShowDrillDetail(false)}>
          <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header bg-primary text-white">
                <h5>🔍 {drillDetailTitle}</h5>
                <button className="btn-close btn-close-white" onClick={() => setShowDrillDetail(false)}></button>
              </div>
              <div className="modal-body">
                <div className="table-responsive">
                  <table className="table table-bordered">
                    <thead className="table-primary">
                      <tr>
                        {drillDetailData.length > 0 && Object.keys(drillDetailData[0]).map(key => (
                          <th key={key}>{key}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {drillDetailData.map((item, idx) => (
                        <tr key={idx}>
                          {Object.values(item).map((val, i) => (
                            <td key={i}>{typeof val === 'object' ? JSON.stringify(val) : String(val)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowDrillDetail(false)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showForecast && forecastData && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-xl">
            <div className="modal-content">
              <div className="modal-header bg-primary text-white">
                <h5>📈 Sales Forecast</h5>
                <button className="btn-close btn-close-white" onClick={() => setShowForecast(false)}></button>
              </div>
              <div className="modal-body">
                <ResponsiveContainer width="100%" height={450}>
                  <LineChart data={[...(forecastData.historical?.slice(-30) || []), ...(forecastData.forecast30Days || [])]}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip formatter={(v) => `$${v?.toLocaleString()}`} />
                    <Legend />
                    <Line type="monotone" dataKey="DailyRevenue" stroke="#8884d8" name="Historical" />
                    <Line type="monotone" dataKey="predictedRevenue" stroke="#ff7300" name="Forecast" strokeDasharray="5 5" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowForecast(false)}>Close</button></div>
            </div>
          </div>
        </div>
      )}

      {showLowStock && lowStockAlerts && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header bg-warning">
                <h5>⚠️ Low Stock Alerts</h5>
                <button className="btn-close" onClick={() => setShowLowStock(false)}></button>
              </div>
              <div className="modal-body">
                <h6>Critical Stock</h6>
                <table className="table table-bordered">
                  <thead className="table-danger">
                    <tr><th>Product</th><th>Stock</th><th>Days Left</th></tr>
                  </thead>
                  <tbody>
                    {lowStockAlerts.critical?.slice(0, 5).map(p => (
                      <tr key={p.ProductID}>
                        <td>{p.ProductName}</td>
                        <td>{p.StockQuantity}</td>
                        <td className="text-danger"><strong>{p.daysUntilOutOfStock} days</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowLowStock(false)}>Close</button></div>
            </div>
          </div>
        </div>
      )}

      {showSeasonal && seasonalData && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header bg-info text-white">
                <h5>📅 Seasonal Analysis</h5>
                <button className="btn-close btn-close-white" onClick={() => setShowSeasonal(false)}></button>
              </div>
              <div className="modal-body">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={seasonalData.seasonalFactors}>
                    <CartesianGrid /><XAxis dataKey="month" /><YAxis />
                    <Tooltip formatter={(v) => `$${v?.toLocaleString()}`} />
                    <Bar dataKey="revenue" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowSeasonal(false)}>Close</button></div>
            </div>
          </div>
        </div>
      )}

      {showSimulation && simulationData && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header bg-success text-white">
                <h5>What-If Simulation: {simulationData.simulationParams?.priceChangePercent}% Price Change</h5>
                <button className="btn-close btn-close-white" onClick={() => setShowSimulation(false)}></button>
              </div>
              <div className="modal-body">
                <div className="alert alert-info">
                  Projected Revenue: <strong>${simulationData.summary?.totalProjectedRevenue?.toLocaleString()}</strong> (Impact: {simulationData.summary?.totalImpactPercent}%)
                </div>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowSimulation(false)}>Close</button></div>
            </div>
          </div>
        </div>
      )}

      {showDrill && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5>{drillTitle}</h5>
                <button className="btn-close" onClick={() => setShowDrill(false)}></button>
              </div>
              <div className="modal-body">
                <table className="table table-bordered">
                  <thead className="table-primary"><tr><th>Name</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {drillData.map((item, i) => (
                      <tr key={i}>
                        <td className={darkMode ? 'text-light' : ''}>{item.City || item.ProductName}</td>
                        <td className={darkMode ? 'text-light' : ''}>${(item.TotalRevenue || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;