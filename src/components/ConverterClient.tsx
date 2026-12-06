'use client'

import { useState } from 'react'
import {
  bijoyToUnicode,
  unicodeToBijoy,
  fixBrokenBijoy,
  fixBrokenUnicode,
} from '@/lib/bijoyConverter'

export function ConverterClient() {
  const [bijoy, setBijoy] = useState('')
  const [unicode, setUnicode] = useState('')

  return (
    <div className="main-container-inner">
      <div className="outerInputLayout flex flex-col gap-y-9 my-7 max-lg:mx-5">
        <div className="inputLayout">
          <textarea
            id="input2"
            value={unicode}
            onChange={(e) =>
              setUnicode(bijoyToUnicode(unicodeToBijoy(e.target.value)))
            }
            placeholder="ইউনিকোড কি-বোর্ডের লেখা এখানে পেস্ট করুন"
            className="w-full h-[200px] dark:text-black unicode-text text-[1.25rem] border border-gray-300 rounded-md p-3 bg-white"
          />
        </div>

        <div className="converterBtn flex flex-row items-center justify-center gap-x-10 max-lg:flex-col">
          <button
            onClick={() => setUnicode(bijoyToUnicode(bijoy))}
            className="border w-1/4 max-md:w-full max-md:mb-3 bg-black text-white text-center rounded-md py-3 px-5 cursor-pointer flex flex-row items-center justify-center gap-5 hover:bg-gray-800 transition-colors"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="text-sm whitespace-nowrap">Convert To Unicode</p>
          </button>

          <button
            onClick={() => setBijoy(unicodeToBijoy(unicode))}
            className="border w-1/4 max-md:w-full max-md:mb-3 bg-black text-white text-center rounded-md py-3 px-5 cursor-pointer flex flex-row items-center justify-center gap-5 hover:bg-gray-800 transition-colors"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M19.5 13.5L12 21m0 0l-7.5-7.5M12 21V3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="text-sm whitespace-nowrap">Convert To Bijoy</p>
          </button>

          <button
            onClick={() => setBijoy(fixBrokenBijoy(bijoy))}
            className="border w-1/4 max-md:w-full max-md:mb-3 bg-black text-white text-center rounded-md py-3 px-5 cursor-pointer flex flex-row items-center justify-center gap-5 hover:bg-gray-800 transition-colors"
          >
            <p className="text-sm whitespace-nowrap">Fix broken bijoy</p>
          </button>

          <button
            onClick={() => setUnicode(fixBrokenUnicode(unicode))}
            className="border w-1/4 max-md:w-full max-md:mb-3 bg-black text-white text-center rounded-md py-3 px-5 cursor-pointer flex flex-row items-center justify-center gap-5 hover:bg-gray-800 transition-colors"
          >
            <p className="text-sm whitespace-nowrap">Fix broken unicode</p>
          </button>

          <button
            onClick={() => {
              setBijoy('')
              setUnicode('')
            }}
            className="border w-1/4 max-md:w-full bg-red-700 hover:bg-red-900 text-white text-center rounded-md py-3 px-5 cursor-pointer transition-colors"
          >
            <p className="text-sm">Reset</p>
          </button>
        </div>

        <div className="inputLayout">
          <textarea
            id="input1"
            value={bijoy}
            onChange={(e) => setBijoy(e.target.value)}
            placeholder="বিজয় কি-বোর্ডের লেখা এখানে পেস্ট করুন"
            className="w-full h-[200px] dark:text-black bijoy-text text-[1.25rem] border border-gray-300 rounded-md p-3 bg-white"
          />
        </div>
      </div>
    </div>
  )
}
