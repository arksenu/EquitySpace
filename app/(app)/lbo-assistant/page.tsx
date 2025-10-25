'use client';

import React, {
    useState,
    useEffect,
    useMemo,
    useCallback,
    useRef,
    FC,
    SVGProps,
    ChangeEvent,
    FormEvent,
    FocusEvent,
  } from 'react';
  // @ts-ignore (Allowing CDN import for this example)
  import ReactMarkdown from 'react-markdown';
  import remarkGfm from 'remark-gfm'; 
  
  // --- TYPE DEFINITIONS ---
  
  type FormatType = 'number' | 'percent';
  
  /** Interface for a single assumption */
  interface Assumption {
    label: string;
    value: number;
    format: FormatType;
    isForecastInput?: boolean;
  }
  
  /** Interface for a time-series line item */
  interface TimeSeries {
    label: string;
    values: number[];
    format: FormatType;
    isCalculated: boolean;
    id?: string; // Will be added in renderCell
  }
  
  /** Sections of the model */
  type AssumptionsSection = Record<string, Assumption>;
  
  interface ProjectionsSection {
    revenue: TimeSeries;
    ebitda: TimeSeries;
    fcf: TimeSeries;
    cash: TimeSeries;
    debt: TimeSeries;
    netDebt: TimeSeries;
    [key: string]: TimeSeries; // For dynamic access
  }
  
  interface DebtScheduleSection {
    debtBeginning: TimeSeries;
    requiredPaydown: TimeSeries;
    optionalPaydown: TimeSeries;
    debtEnding: TimeSeries;
    [key: string]: TimeSeries; // For dynamic access
  }
  
  /** The main model data structure */
  interface ModelData {
    assumptions: AssumptionsSection;
    projections: ProjectionsSection;
    debtSchedule: DebtScheduleSection;
  }
  
  /** Type for the main model section keys */
  type ModelSectionKey = 'assumptions' | 'projections' | 'debtSchedule';
  
  /** OpenAI Tool Call structure */
  interface ToolCall {
    id: string;
    type: 'function';
    function: {
      name: string;
      arguments: string; // This is a JSON string
    };
  }
  
  /** Chat message structure for state */
  interface ChatMessage {
    id: string;
    role: 'user' | 'assistant' | 'tool';
    content: string | null;
    tool_calls?: ToolCall[];
    name?: string; // For tool role
    tool_call_id?: string; // For tool result
  }
  
  /** Arguments for the update_lbo_model tool */
  interface ToolUpdate {
    section: ModelSectionKey;
    id: string;
    year: number | null;
    value: number;
  }
  
  // --- ICONS (Typed as React Function Components) ---
  
  const BotIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 8V4H8" />
      <rect width="16" height="12" x="4" y="8" rx="2" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
    </svg>
  );
  
  const UserIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
  
  const SendIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="m22 2-11 11" />
    </svg>
  );
  
  const KeyIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="m21 2-9.6 9.6" />
      <path d="m15.5 7.5 3 3L22 7l-3-3" />
    </svg>
  );
  
  const EyeIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
  
  const EyeOffIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" x2="22" y1="2" y2="22" />
    </svg>
  );
  
  const WrenchIcon: FC<SVGProps<SVGSVGElement>> = (props) => (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.4 1.4a1 1 0 0 0 1.4 0l3.5-3.5a1 1 0 0 0 0-1.4l-1.4-1.4a1 1 0 0 0-1.4 0L14.7 6.3z" />
      <path d="M9.6 9.6 3.1 16.1a5.5 5.5 0 0 0 7.8 7.8l6.5-6.5" />
      <path d="m12.5 11.5 2 2" />
    </svg>
  );
  
  // --- HELPER: Password Input Component ---
  
  interface PasswordInputProps {
    value: string;
    onChange: (e: ChangeEvent<HTMLInputElement>) => void;
    placeholder: string;
  }
  
  const PasswordInput: FC<PasswordInputProps> = ({
    value,
    onChange,
    placeholder,
  }) => {
    const [show, setShow] = useState<boolean>(false);
    return (
      <div className="relative">
        <KeyIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          {show ? (
            <EyeOffIcon className="h-5 w-5" />
          ) : (
            <EyeIcon className="h-5 w-5" />
          )}
        </button>
      </div>
    );
  };
  
  // --- HELPER: Number Formatting ---
  
  const formatNumber = (num: number | string, decimals: number = 0): string => {
    const number = Number(num);
    if (isNaN(number)) return String(num); // Return original as string if not a number
    // Avoid -0.0
    if (Object.is(number, -0)) return '0.0';
    return number.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };
  
  const formatPercent = (num: number | string): string => {
    const number = Number(num);
    if (isNaN(number)) return String(num);
    if (Object.is(number, -0)) return '0.0%';
    return (
      (number * 100).toLocaleString('en-US', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }) + '%'
    );
  };
  
  // --- CONSTANTS ---
  const PROJECTION_YEARS: number[] = [2012, 2013, 2014, 2015, 2016, 2017, 2018];
  const NUM_ACTUALS: number = 3;
  const REQUIRED_PAYDOWN: number = 1000;
  
  // --- Initial LBO Model Data Structure (based on WSP-Simple-LBO-Model.xlsx - LBO.csv) ---
  const getInitialModelData = (): ModelData => {
    // Base assumptions
    const assumptions: AssumptionsSection = {
      currentSharePrice: {
        label: 'Current Share Price',
        value: 30,
        format: 'number',
      },
      sharesOutstanding: {
        label: 'Fully Diluted Shares Outstanding',
        value: 500,
        format: 'number',
      },
      currentDebt: { label: 'Current Debt', value: 600, format: 'number' },
      currentCash: { label: 'Current Cash', value: 100, format: 'number' },
      exitDate: { label: 'Exit Date', value: 2018, format: 'number' },
      debtCapacityMultiple: {
        label: 'LBO Debt Capacity (Net debt/EBITDA)',
        value: 6,
        format: 'number',
      },
      minCashBalance: {
        label: 'Minimum cash balance',
        value: 50,
        format: 'number',
      },
      requiredReturn: {
        label: 'Financial Sponsor Required Equity Return',
        value: 0.25,
        format: 'percent',
      },
      // Key assumptions for the forecast
      revenueGrowthRate: {
        label: 'Revenue Growth Rate (%)',
        value: 0.1,
        format: 'percent',
        isForecastInput: true,
      },
      ebitdaMargin: {
        label: 'EBITDA Margin (%)',
        value: 0.4,
        format: 'percent',
        isForecastInput: true,
      },
      fcfMargin: {
        label: 'FCF Margin (%)',
        value: 0.08,
        format: 'percent',
        isForecastInput: true,
      },
    };
  
    // Projections - seed with 3 years of actuals
    // Estimates (2015-2018) are pre-populated based on default assumptions
    const projections: ProjectionsSection = {
      revenue: {
        label: 'Revenue',
        values: [6000, 6500, 7000, 7700, 8470, 9317, 10249],
        format: 'number',
        isCalculated: false, // User can edit projection years
      },
      ebitda: {
        label: 'EBITDA',
        values: [2400, 2600, 2800, 3080, 3388, 3727, 4100],
        format: 'number',
        isCalculated: false, // User can edit projection years
      },
      fcf: {
        label: 'Free cash flow',
        values: [480, 520, 560, 616, 678, 745, 820],
        format: 'number',
        isCalculated: false, // User can edit projection years
      },
      cash: {
        label: 'Cash',
        values: [100, 120, 150, 0, 0, 0, 0], // Will be calculated
        format: 'number',
        isCalculated: true,
      },
      debt: {
        label: 'Debt',
        values: [600, 550, 500, 0, 0, 0, 0], // Will be calculated
        format: 'number',
        isCalculated: true,
      },
      netDebt: {
        label: 'Net Debt',
        values: [500, 430, 350, 0, 0, 0, 0], // Will be calculated
        format: 'number',
        isCalculated: true,
      },
    };
  
    // Debt schedule
    const debtSchedule: DebtScheduleSection = {
      debtBeginning: {
        label: 'LBO Debt, Beginning of Period',
        values: [0, 0, 0, 0, 0, 0, 0], // Will be calculated
        format: 'number',
        isCalculated: true,
      },
      requiredPaydown: {
        label: '- Required paydown',
        values: [
          0,
          0,
          0,
          REQUIRED_PAYDOWN,
          REQUIRED_PAYDOWN,
          REQUIRED_PAYDOWN,
          REQUIRED_PAYDOWN,
        ],
        format: 'number',
        isCalculated: false, // This is an assumption
      },
      optionalPaydown: {
        label: '- Optional paydown',
        values: [0, 0, 0, 0, 0, 0, 0], // Will be calculated
        format: 'number',
        isCalculated: true,
      },
      debtEnding: {
        label: 'LBO Debt, End of Period',
        values: [0, 0, 0, 0, 0, 0, 0], // Will be calculated
        format: 'number',
        isCalculated: true,
      },
    };
  
    return { assumptions, projections, debtSchedule };
  };
  
  // --- CORE: LBO Calculation Engine ---
  /**
   * Takes a modelData object and returns a new one with calculations run.
   * This version calculates debt/cash based on user-provided Revenue/EBITDA/FCF.
   */
  const calculateLBO = (data: ModelData): ModelData => {
    // Create a deep copy to avoid mutating the original state
    const newData: ModelData = JSON.parse(JSON.stringify(data));
  
    const { assumptions, projections, debtSchedule } = newData;
  
    // Get key assumptions
    const ltmEbitda: number = projections.ebitda.values[NUM_ACTUALS - 1]; // 2014 EBITDA
    const debtCapacityMultiple: number = assumptions.debtCapacityMultiple.value;
    const minCash: number = assumptions.minCashBalance.value;
  
    // --- Transaction Day (Start of 2015) ---
    const initialLboDebt: number = ltmEbitda * debtCapacityMultiple;
  
    // Loop through projection years starting from 2015 (index 3)
    for (let i = NUM_ACTUALS; i < PROJECTION_YEARS.length; i++) {
      const prevCash: number = projections.cash.values[i - 1];
      const prevDebt: number = debtSchedule.debtEnding.values[i - 1];
  
      // 1. Read Projections (these are inputs now)
      const currentFcf: number = projections.fcf.values[i];
  
      // 2. Calculate Debt Schedule
      const debtBeginning: number =
        i === NUM_ACTUALS ? initialLboDebt : prevDebt;
      debtSchedule.debtBeginning.values[i] = debtBeginning;
  
      const requiredPaydown: number = debtSchedule.requiredPaydown.values[i];
  
      // Calculate available cash for optional paydown
      // Note: FCF is just FCF. We add it to existing cash.
      const cashAvailable: number = prevCash + currentFcf;
      let optionalPaydown: number = Math.max(0, cashAvailable - minCash);
  
      // Cap optional paydown at remaining debt
      const debtBeforeOptional: number = debtBeginning - requiredPaydown;
      optionalPaydown = Math.min(
        optionalPaydown,
        Math.max(0, debtBeforeOptional)
      );
  
      debtSchedule.optionalPaydown.values[i] = optionalPaydown;
  
      // Calculate ending debt
      const debtEnding: number =
        debtBeginning - requiredPaydown - optionalPaydown;
      debtSchedule.debtEnding.values[i] = debtEnding;
  
      // 3. Calculate main balance sheet items
      // Cash = Prior Cash + FCF - Optional Paydown
      const currentCash: number = prevCash + currentFcf - optionalPaydown;
      projections.cash.values[i] = currentCash;
  
      // Main debt tracks ending LBO debt
      projections.debt.values[i] = debtEnding;
      projections.netDebt.values[i] = debtEnding - currentCash;
    }
  
    return newData;
  };
  
  // --- LBO Model Component ---
  
  type DataChangeHandler = (
    section: ModelSectionKey,
    id: string,
    yearIndex: number | null,
    value: number
  ) => void;
  
  interface LBOModelProps {
    modelData: ModelData;
    onDataChange: DataChangeHandler;
    highlightedCells: Set<string>;
    pendingUpdates: Set<string>;
  }
  
  const LBOModel: FC<LBOModelProps> = ({
    modelData,
    onDataChange,
    highlightedCells,
    pendingUpdates,
  }) => {
    const handleAssumptionChange = (id: string, value: number) => {
      onDataChange('assumptions', id, null, value);
    };
  
    const handleTimeSeriesChange = (
      section: 'projections' | 'debtSchedule',
      id: string,
      yearIndex: number,
      value: number
    ) => {
      onDataChange(section, id, yearIndex, value);
    };
  
    // Render helper for assumption inputs
    const renderAssumptionInput = (id: string, item: Assumption) => {
      let value: string | number = item.value;
      if (item.format === 'percent') {
        value = (item.value * 100).toFixed(1);
      }
  
      const onChange = (e: ChangeEvent<HTMLInputElement>) => {
        let rawValue = e.target.value;
        let numericValue: number;
        if (item.format === 'percent') {
          numericValue = parseFloat(rawValue) / 100;
        } else {
          numericValue = parseFloat(rawValue);
        }
        
        if (!isNaN(numericValue)) {
          handleAssumptionChange(id, numericValue);
        }
      };
  
      return (
        <input
          type="text"
          value={value}
          onChange={onChange}
          className="w-full px-2 py-1 border border-transparent rounded-md focus:outline-none focus:border-blue-500 focus:bg-white bg-gray-50 hover:bg-gray-100"
        />
      );
    };
  
    // Render helper for time-series inputs
    const renderCell = (
      item: TimeSeries & { id: string },
      yearIndex: number,
      section: 'projections' | 'debtSchedule'
    ) => {
      const value: number = item.values[yearIndex];
  
      const cellKey: string = `${section}-${item.id}-${yearIndex}`;
      const isHighlighted: boolean = highlightedCells.has(cellKey);
      const isPending: boolean = pendingUpdates.has(cellKey);
  
      // Use different backgrounds for inputs vs calculated cells
      let bgClass: string = 'bg-gray-100 hover:bg-gray-200'; // Calculated
      if (yearIndex < NUM_ACTUALS) {
        bgClass = 'bg-gray-200 font-medium'; // Actuals
      } else if (!item.isCalculated) {
        bgClass = 'bg-blue-50 hover:bg-blue-100'; // Inputs
      }
  
      if (isPending) {
        return (
          <div className="w-full px-2 py-1 rounded-md bg-gray-200 min-h-[30px]">
            <div className="w-full h-5 bg-gray-300 rounded animate-pulse"></div>
          </div>
        );
      }
  
      return (
        <CellInput
          value={value}
          format={item.format}
          onChange={(newValue) => {
            handleTimeSeriesChange(section, item.id, yearIndex, newValue);
          }}
          className={`w-full text-right ${bgClass} ${
            isHighlighted ? 'cell-highlight' : ''
          }`}
        />
      );
    };
  
    return (
      <div className="flex-1 overflow-auto p-6 bg-gray-50">
        {/* Animation Styles */}
        <style>{`
          @keyframes flash-yellow {
            0% { background-color: #fef08a; } /* yellow-200 */
            70% { background-color: #fef08a; }
            100% { background-color: transparent; }
          }
          .cell-highlight {
            animation: flash-yellow 1.5s ease-out;
          }
        `}</style>
  
        <h1 className="text-2xl font-bold text-gray-800 mb-6">
          LBO Model: Company XYZ
        </h1>
  
        {/* --- Assumptions Table --- */}
        <div className="mb-8 bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
          <h2 className="text-lg font-semibold text-gray-700 p-4 border-b border-gray-200">
            LBO Assumptions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
            {Object.entries(modelData.assumptions).map(([id, item]) => (
              <div
                key={id}
                className="p-2 rounded-lg bg-gray-50 border border-gray-100"
              >
                <label className="text-sm font-medium text-gray-500 block mb-1">
                  {item.label}
                </label>
                {item.isForecastInput ? (
                  renderAssumptionInput(id, item)
                ) : (
                  <span className="text-base font-medium text-gray-800 px-2 py-1 block">
                    {item.format === 'percent'
                      ? formatPercent(item.value)
                      : formatNumber(item.value)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
  
        {/* --- Projections Table --- */}
        <div className="mb-8 bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
          <h2 className="text-lg font-semibold text-gray-700 p-4 border-b border-gray-200">
            Projected Annual Forecast
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-100 z-10">
                    Select Operating & Financial Data
                  </th>
                  {PROJECTION_YEARS.map((year, index) => (
                    <th
                      key={year}
                      className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider"
                    >
                      {year} {index < NUM_ACTUALS ? '(A)' : '(E)'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {Object.entries(modelData.projections).map(([id, item]) => (
                  <tr key={id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-800 sticky left-0 bg-white hover:bg-gray-50 z-10">
                      {item.label}
                    </td>
                    {item.values.map((_, index) => (
                      <td
                        key={index}
                        className="px-1 py-1 whitespace-nowrap text-sm text-gray-700"
                      >
                        {renderCell({ ...item, id }, index, 'projections')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
  
        {/* --- Debt Schedule Table --- */}
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
          <h2 className="text-lg font-semibold text-gray-700 p-4 border-b border-gray-200">
            Debt Schedule
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-100 z-10">
                    Debt Schedule
                  </th>
                  {PROJECTION_YEARS.map((year, index) => (
                    <th
                      key={year}
                      className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider"
                    >
                      {year} {index < NUM_ACTUALS ? '(A)' : '(E)'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {Object.entries(modelData.debtSchedule).map(([id, item]) => (
                  <tr key={id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-800 sticky left-0 bg-white hover:bg-gray-50 z-10">
                      {item.label}
                    </td>
                    {item.values.map((_, index) => (
                      <td
                        key={index}
                        className="px-1 py-1 whitespace-nowrap text-sm text-gray-700"
                      >
                        {renderCell({ ...item, id }, index, 'debtSchedule')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };
  
  /**
   * A controlled input component that handles both raw value
   * and formatted display value, to prevent cursor jumping.
   */
  interface CellInputProps {
    value: number;
    format: FormatType;
    onChange: (newValue: number) => void;
    className: string;
  }
  
  const CellInput: FC<CellInputProps> = ({
    value,
    format,
    onChange,
    className,
  }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [display, setDisplay] = useState<string>(() => {
      if (format === 'percent')
        return (value * 100).toLocaleString('en-US', {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        });
      if (format === 'number') return formatNumber(value);
      return String(value);
    });
  
    // Update display when prop value changes (e.g., from calculation)
    useEffect(() => {
      if (document.activeElement === inputRef.current) {
        // Don't fight the user's typing
        return;
      }
      let formatted: string;
      if (format === 'percent') {
        formatted = (value * 100).toLocaleString('en-US', {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        });
      } else if (format === 'number') {
        formatted = formatNumber(value);
      } else {
        formatted = String(value); // Ensure it's a string
      }
      setDisplay(formatted);
    }, [value, format]);
  
    const onCellChange = (e: ChangeEvent<HTMLInputElement>) => {
      setDisplay(e.target.value);
    };
  
    const onCellBlur = (e: FocusEvent<HTMLInputElement>) => {
      let numericValue = parseFloat(display.toString().replace(/,/g, ''));
      if (isNaN(numericValue)) numericValue = 0;
  
      if (format === 'percent' && !isNaN(numericValue)) {
        // If user types "8.5" for a percent, it should be 0.085
        numericValue = numericValue / 100;
      }
  
      onChange(numericValue);
    };
  
    return (
      <input
        ref={inputRef}
        type="text"
        value={display}
        onChange={onCellChange}
        onBlur={onCellBlur}
        className={`px-2 py-1 border border-transparent rounded-md focus:outline-none focus:border-blue-500 focus:bg-white ${className}`}
      />
    );
  };
  
  // --- Chatbot Component ---
  
  interface ChatbotProps {
    messages: ChatMessage[];
    onQuery: (query: string) => void;
    isLoading: boolean;
    apiKey: string;
    onApiKeyChange: (key: string) => void;
  }
  
  const Chatbot: FC<ChatbotProps> = ({
    messages,
    onQuery,
    isLoading,
    apiKey,
    onApiKeyChange,
  }) => {
    const [input, setInput] = useState<string>('');
    const chatEndRef = React.useRef<HTMLDivElement>(null);
  
    useEffect(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);
  
    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        onQuery(input);
        setInput('');
      }
    };
  
    const renderMessageContent = (msg: ChatMessage) => {
      if (msg.role === 'assistant' && msg.tool_calls) {
        return (
          <div className="space-y-2">
            {msg.tool_calls.map((toolCall, index) => (
              <div
                key={index}
                className="flex items-center space-x-2 text-xs text-gray-500"
              >
                <WrenchIcon className="h-4 w-4 flex-shrink-0" />
                <span>
                  Calling tool: <strong>{toolCall.function.name}</strong>...
                </span>
              </div>
            ))}
          </div>
        );
      }
      if (msg.role === 'tool') {
        let content = msg.content;
        // Check if it's the 'answer_lbo_question' tool and simplify the message
        if (msg.name === 'answer_lbo_question') {
          content = 'Model data provided to AI.';
        }
        return (
          <div className="text-xs">
            <WrenchIcon className="h-4 w-4 inline-block mr-1 text-purple-600" />
            <strong>Tool Result:</strong> {content}
          </div>
        );
      }
      return (
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {msg.content || ''}
        </ReactMarkdown>
      );
    };
  
    return (
      <div className="w-full md:w-[400px] lg:w-[450px] border-l border-gray-200 bg-white flex flex-col h-full">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">AI LBO Assistant</h2>
        </div>
  
        {/* <div className="p-4">
          <PasswordInput
            value={apiKey}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              onApiKeyChange(e.target.value)
            }
            placeholder="Enter OpenAI API Key"
          />
        </div> */}
  
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.role === 'assistant' && (
                <BotIcon className="h-6 w-6 text-blue-600 mr-2 flex-shrink-0" />
              )}
              <div
                className={`max-w-xs lg:max-w-sm px-4 py-3 rounded-xl ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-gray-100 text-gray-800 rounded-bl-none'
                } ${msg.role === 'tool' ? 'bg-purple-50 text-purple-800' : ''}`}
              >
                {renderMessageContent(msg)}
              </div>
              {msg.role === 'user' && (
                <UserIcon className="h-6 w-6 text-gray-400 ml-2 flex-shrink-0" />
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <BotIcon className="h-6 w-6 text-blue-600 mr-2 flex-shrink-0 animate-pulse" />
              <div className="max-w-xs lg:max-w-sm px-4 py-3 rounded-xl bg-gray-100 text-gray-800 rounded-bl-none">
                <div className="flex items-center space-x-2">
                  <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
  
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-gray-200 bg-white"
        >
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={input}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setInput(e.target.value)
              }
              placeholder="Set 2015 revenue to 8000..."
              className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isLoading || !apiKey}
            />
            <button
              type="submit"
              className="bg-blue-600 text-white p-2 rounded-lg enabled:hover:bg-blue-700 disabled:opacity-50"
              disabled={isLoading || !input.trim() || !apiKey}
            >
              <SendIcon className="h-5 w-5" />
            </button>
          </div>
          {!apiKey && (
            <p className="text-xs text-red-500 mt-2">
              Please enter your OpenAI API key to enable the chat.
            </p>
          )}
        </form>
      </div>
    );
  };
  
  // --- Main App Component ---
  
  const App: FC = () => {
    // Run calculateLBO once on init to populate cash/debt from seeded data
    const [modelData, setModelData] = useState<ModelData>(() =>
      calculateLBO(getInitialModelData())
    );
  
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
      {
        id: '0',
        role: 'assistant',
        content:
          "Hello! I'm your LBO model assistant. All cells are editable, but be aware that calculated cells (gray) will auto-recalculate. Try 'Set revenue growth to 8%'.",
      },
    ]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [apiKey, setApiKey] = useState<string>(process.env.NEXT_PUBLIC_OPENAI_API_KEY || '');
    const [highlightedCells, setHighlightedCells] = useState<Set<string>>(
      new Set()
    );
    const [pendingUpdates, setPendingUpdates] = useState<Set<string>>(new Set());
  
    // Main handler for any data change (manual or AI)
    // This function applies the change and then triggers a full recalculation
    const handleDataChange = useCallback(
      (
        section: ModelSectionKey,
        id: string,
        yearIndex: number | null,
        value: number
      ) => {
        setModelData((prevData) => {
          // Create a deep copy
          const newData: ModelData = JSON.parse(JSON.stringify(prevData));
  
          // Apply the specific change
          if (yearIndex !== null) {
            // This is a time-series change
            if (
              newData[section as 'projections' | 'debtSchedule'] &&
              newData[section as 'projections' | 'debtSchedule'][id]
            ) {
              newData[section as 'projections' | 'debtSchedule'][id].values[
                yearIndex
              ] = value;
            }
          } else {
            // This is an assumption change
            if (
              newData[section as 'assumptions'] &&
              newData[section as 'assumptions'][id]
            ) {
              newData[section as 'assumptions'][id].value = value;
            }
          }
  
          // Run the full recalculation on the new data
          const calculatedData = calculateLBO(newData);
          return calculatedData;
        });
      },
      []
    );
  
    // --- AI Tool Definitions (JSON Schema for OpenAI) ---
  
    // Creates a map of { "Revenue Growth Rate (%)": "revenueGrowthRate", ... }
    const labelToIdMap = useMemo<
      Record<string, string | { id: string; section: string }>
    >(() => {
      const map: Record<string, string | { id: string; section: string }> = {};
      Object.entries(modelData.assumptions).forEach(([id, item]) => {
        map[item.label] = id;
      });
      Object.entries(modelData.projections).forEach(([id, item]) => {
        map[item.label] = { id, section: 'projections' };
      });
      Object.entries(modelData.debtSchedule).forEach(([id, item]) => {
        map[item.label] = { id, section: 'debtSchedule' };
      });
      return map;
    }, [modelData]);
  
    const tools: any[] = [
      {
        type: 'function',
        function: {
          name: 'update_lbo_model',
          description:
            'Update one or more values in the LBO model. Use this for any request to change, set, or modify data.',
          parameters: {
            type: 'object',
            properties: {
              updates: {
                type: 'array',
                description: 'A list of updates to perform.',
                items: {
                  type: 'object',
                  properties: {
                    section: {
                      type: 'string',
                      enum: ['assumptions', 'projections', 'debtSchedule'],
                      description: 'The section of the model to update.',
                    },
                    id: {
                      type: 'string',
                      description:
                        'The programmatic ID of the item to change (e.g., "revenueGrowthRate", "revenue", "requiredPaydown").',
                    },
                    year: {
                      type: 'number',
                      nullable: true,
                      description:
                        'The year to update (e.g., 2015). Use `null` for non-time-series assumptions.',
                    },
                    value: {
                      type: 'number',
                      description:
                        'The new numeric value. (e.g., 4000000, or 0.08 for 8%).',
                    },
                  },
                  required: ['section', 'id', 'value'],
                },
              },
            },
            required: ['updates'],
          },
        },
      },
      {
        type: 'function',
        function: {
          name: 'answer_lbo_question',
          description:
            "Answer a question about the LBO model. Use this to get context or data to answer a user's question.",
          parameters: {
            type: 'object',
            properties: {
              question: {
                type: 'string',
                description:
                  'The user\'s question about the model (e.g., "What is the exit date?", "What is the calculated entry debt?").',
              },
            },
            required: ['question'],
          },
        },
      },
    ];
  
    // --- OpenAI API Call (Tool-enabled) ---
    const handleChatQuery = async (query: string) => {
      setIsLoading(true);
      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: query,
      };
      const newMessages: ChatMessage[] = [...chatHistory, userMessage];
      setChatHistory(newMessages);
  
      const systemPrompt = `You are an expert Private Equity financial analyst AI. Your goal is to help the user edit an LBO model.
  - You have access to two tools: \`update_lbo_model\` and \`answer_lbo_question\`.
  - Use \`update_lbo_model\` for any request to *change* data.
  - Use \`answer_lbo_question\` for any request to *get* data or answer a question.
  - The LBO transaction happens at the start of 2015. Years 2012-2014 are 'Actuals'. Years 2015-2018 are 'Estimates'.
  - **CRITICAL:** If a user asks to set a growth rate (e.g., "set 10% revenue growth"), you MUST calculate the values for *all* estimate years (2015-2018) and send an update for *each year*.
    - Example: Base year 2014 Revenue is 7000. For 10% growth:
      - 2015: 7000 * 1.10 = 7700
      - 2016: 7700 * 1.10 = 8470
      - 2017: 8470 * 1.10 = 9317
      - 2018: 9317 * 1.10 = 10249
    - You would send 4 updates in the \`update_lbo_model\` call.
  - Always convert percentages to decimals (e.g., "8%" -> 0.08).
  - Always convert numbers with "M" or "million" to full numbers (e.g., "4M" -> 4000000).
  - **Note on edits:** The model will automatically recalculate dependent cells (like Cash, Debt) after every update. If the user tries to edit a calculated cell, it will be overwritten by the new calculation. You should just perform the update as requested.
  
  **Model Structure Map (Label to ID):**
  ${JSON.stringify(labelToIdMap, null, 2)}
  `;
  
      try {
        // First API call: Send prompt and tools
        const response = await fetch(
          'https://api.openai.com/v1/chat/completions',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: 'gpt-4o',
              messages: newMessages.map(({ id, ...rest }) => rest), // Send history without IDs
              tools: tools,
              tool_choice: 'auto',
            }),
          }
        );
  
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.error.message || 'Failed to fetch from OpenAI'
          );
        }
  
        const data = await response.json();
        // We expect aiMessage to be a partial ChatMessage (missing id)
        const aiMessage: Omit<ChatMessage, 'id'> = data.choices[0].message;
  
        // Add AI's response (which could be tool calls) to history
        const messagesWithToolCall: ChatMessage[] = [
          ...newMessages,
          { ...aiMessage, id: crypto.randomUUID() },
        ];
        setChatHistory(messagesWithToolCall);
  
        // --- Check if AI wants to call a tool ---
        if (aiMessage.tool_calls) {
          const toolResults = [];
          const newHighlightedCells = new Set<string>();
          const newPendingUpdates = new Set<string>();
  
          // --- PRE-TOOL-CALL: Identify pending updates for loading shell ---
          for (const toolCall of aiMessage.tool_calls) {
            if (toolCall.function.name === 'update_lbo_model') {
              const args = JSON.parse(toolCall.function.arguments);
              args.updates.forEach((update: ToolUpdate) => {
                const { id, year, section } = update;
                const yearIndex = year ? PROJECTION_YEARS.indexOf(year) : null;
                if (yearIndex !== null && yearIndex > -1) {
                  newPendingUpdates.add(`${section}-${id}-${yearIndex}`);
                }
                // We could also highlight assumption changes here if they had keys
              });
            }
          }
          setPendingUpdates(newPendingUpdates);
          // --- End Pre-tool-call ---
  
          for (const toolCall of aiMessage.tool_calls) {
            const func = toolCall.function;
            const args = JSON.parse(func.arguments);
            let toolContent: string = '';
  
            if (func.name === 'update_lbo_model') {
              // --- Execute update_lbo_model tool ---
              let updatesApplied: string[] = [];
              let errors: string[] = [];
              args.updates.forEach((update: ToolUpdate) => {
                try {
                  const { id, year, value, section } = update;
                  const yearIndex = year ? PROJECTION_YEARS.indexOf(year) : null;
  
                  if (year && yearIndex === -1)
                    throw new Error(`Invalid year: ${year}`);
  
                  const item = (modelData[section] as any)?.[id] as
                    | Assumption
                    | TimeSeries;
                  if (!item)
                    throw new Error(`Item not found: ${section}.${id}`);
  
                  // Apply the change
                  handleDataChange(section, id, yearIndex, value);
  
                  // Add to highlight set
                  if (yearIndex !== null && yearIndex > -1) {
                    newHighlightedCells.add(`${section}-${id}-${yearIndex}`);
                  }
  
                  updatesApplied.push(
                    `${item.label} ${
                      year ? `in ${year}` : ''
                    } set to ${formatNumber(value)}`
                  );
                } catch (err: any) {
                  errors.push(err.message);
                }
              });
  
              // Trigger the animation
              setHighlightedCells(newHighlightedCells);
              setTimeout(() => setHighlightedCells(new Set()), 1500); // Clear after 1.5s
  
              toolContent = `Updates Applied: ${
                updatesApplied.length > 0 ? updatesApplied.join(', ') : 'None'
              }. Errors: ${errors.length > 0 ? errors.join(', ') : 'None'}.`;
            } else if (func.name === 'answer_lbo_question') {
              // --- Execute answer_lbo_question tool ---
              // Provide the *entire model* as context for the AI to answer from
              toolContent = JSON.stringify(modelData); // This is for the AI, not the user
            }
  
            toolResults.push({
              tool_call_id: toolCall.id,
              role: 'tool' as const,
              name: func.name,
              content: toolContent, // The user-facing message is handled in renderMessageContent
            });
          }
  
          // Add tool results to history
          const messagesWithToolResults: ChatMessage[] = [
            ...messagesWithToolCall,
            ...toolResults.map((res) => ({
              ...res,
              id: crypto.randomUUID(),
            })),
          ];
          setChatHistory(messagesWithToolResults);
  
          // --- Second API call: Send tool results back to AI ---
          const secondResponse = await fetch(
            'https://api.openai.com/v1/chat/completions',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
              },
              body: JSON.stringify({
                model: 'gpt-4o',
                messages: messagesWithToolResults.map(({ id, ...rest }) => rest), // Send full history
              }),
            }
          );
  
          if (!secondResponse.ok) {
            const errorData = await secondResponse.json();
            throw new Error(
              errorData.error.message || 'Failed to fetch 2nd response from OpenAI'
            );
          }
  
          const secondData = await secondResponse.json();
          const finalAiMessage: Omit<ChatMessage, 'id'> =
            secondData.choices[0].message;
  
          // Add final AI response to history
          setChatHistory((prev) => [
            ...prev,
            { ...finalAiMessage, id: crypto.randomUUID() },
          ]);
        } else {
          // No tool call, just a simple chat message. Already added.
        }
      } catch (error: any) {
        console.error(error);
        setChatHistory((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: `Error: ${error.message}`,
          },
        ]);
      } finally {
        setIsLoading(false);
        setPendingUpdates(new Set()); // Clear pending updates
      }
    };
  
    return (
      <div className="flex w-full h-screen font-sans">
        <LBOModel
          modelData={modelData}
          onDataChange={handleDataChange}
          highlightedCells={highlightedCells}
          pendingUpdates={pendingUpdates}
        />
        <Chatbot
          messages={chatHistory}
          onQuery={handleChatQuery}
          isLoading={isLoading}
          apiKey={apiKey}
          onApiKeyChange={setApiKey}
        />
      </div>
    );
  };
  
  export default App;