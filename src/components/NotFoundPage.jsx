import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

const NOT_FOUND_SVG_SRC = '/Error404.svg'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-white dark:bg-[#071526] flex items-center justify-center select-none">
      <img
        src={NOT_FOUND_SVG_SRC}
        alt="404 Page Not Found"
        className="w-full h-full object-contain"
      />

      <div className="fixed bottom-7 inset-x-0 flex justify-center px-4">
        <button
          id="not-found-go-back"
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 px-6 py-1 rounded text-sm font-semibold bg-[#870d4c] hover:bg-[#9d1159] dark:bg-[#5092D5] dark:hover:bg-[#3f7ec0] text-white shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Go Back</span>
        </button>
      </div>
    </div>
  )
}
