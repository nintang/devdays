"use client"

import Image from "next/image"
import Link from "next/link"
import heroImg from "./hero/hero.webp"
import { ShaderBackground } from "@/components/ui/hero-shader"

export default function Home() {
  return (
    <div className="w-full min-h-screen">
      <ShaderBackground>
        <Image src={heroImg} alt="Hero background" fill priority className="absolute inset-0 object-cover" />
        <div className="absolute inset-0 bg-black/40" />
        <header className="relative z-20 flex items-center justify-between p-6">
          {/* Logo */}
          <div className="flex items-center">
            <svg
              width="24"
              height="24"
              viewBox="0 0 392.02 324.6"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fill="#fff200"
                d="M268.08,0c-27.4,0-51.41,4.43-72.07,13.26C175.36,4.43,151.35,0,123.95,0H0v324.6h123.95c27.37,0,51.38-4.58,72.07-13.7,20.69,9.12,44.7,13.7,72.07,13.7h123.95V0h-123.95ZM324.09,268.36h-47.91c-20.25,0-37.3-4.05-51.18-12.15-12.28-7.17-21.94-17.41-28.99-30.7h0c-7.05,13.29-16.71,23.53-28.99,30.7-13.87,8.1-30.93,12.15-51.18,12.15h-47.91V56.24h47.91c19.8,0,36.67,4.01,50.61,12.04,12.51,7.2,22.35,17.47,29.55,30.77h0c7.2-13.3,17.04-23.57,29.55-30.77,13.95-8.02,30.82-12.04,50.61-12.04h47.91v212.13Z"
              ></path>
            </svg>
          </div>

          {/* Navigation */}
          <nav className="flex items-center space-x-2">
            <a
              href="#"
              className="text-white/80 hover:text-white text-xs font-light px-3 py-2 rounded-full hover:bg-white/10 transition-all duration-200"
            >
              Products
            </a>
            <a
              href="#"
              className="text-white/80 hover:text-white text-xs font-light px-3 py-2 rounded-full hover:bg-white/10 transition-all duration-200"
            >
              Pricing
            </a>
            <a
              href="#"
              className="text-white/80 hover:text-white text-xs font-light px-3 py-2 rounded-full hover:bg-white/10 transition-all duration-200"
            >
              Docs
            </a>
          </nav>

          {/* Login Button Group with Arrow */}
          <Link
            href="/login"
            id="gooey-btn"
            className="relative flex items-center group focus:outline-none"
            style={{ filter: "url(#gooey-filter)" }}
          >
            <span className="absolute right-0 px-2.5 py-2 rounded-full bg-white text-black font-normal text-xs transition-all duration-300 group-hover:bg-white/90 cursor-pointer h-8 flex items-center justify-center -translate-x-10 group-hover:-translate-x-19 z-0">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 17L17 7M17 7H7M17 7V17"
                />
              </svg>
            </span>
            <span className="px-6 py-2 rounded-full bg-white text-black font-normal text-xs transition-all duration-300 group-hover:bg-white/90 cursor-pointer h-8 flex items-center z-10">
              Login
            </span>
          </Link>
        </header>
        <main className="absolute bottom-8 left-8 z-20 max-w-lg">
          <div className="text-left">

            {/* Main Heading */}
            <h1 className="text-5xl md:text-6xl leading-14 tracking-tight text-white mb-4 drop-shadow-lg">
              <span className="italic instrument">Vera</span>
              <br />
              <span className="tracking-tight text-white font-bold">Emissions Insights</span>
            </h1>

            {/* Description */}
            <p className="text-xs font-light text-white/90 mb-4 leading-relaxed drop-shadow-md max-w-md">
              Explore facility data, analyze trends, and generate verification-ready reports
              with AI-powered guidance for emissions reporting and accountability.
            </p>

            {/* Buttons */}
            <div className="flex items-center gap-4 flex-wrap">
              <a href="/copilot" className="px-8 py-3 rounded-full bg-white text-black font-normal text-xs transition-all duration-200 hover:bg-white/90 cursor-pointer">
                Launch AI Copilot
              </a>
              <a href="/dashboard" className="px-8 py-3 rounded-full bg-transparent border border-white/30 text-white font-normal text-xs transition-all duration-200 hover:bg-white/10 hover:border-white/50 cursor-pointer">
                View Dashboard
              </a>
            </div>
          </div>
        </main>
      </ShaderBackground>
    </div>
  )
}
