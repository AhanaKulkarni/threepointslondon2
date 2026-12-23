import React from "react";
import Link from "next/link";
import { Users } from "lucide-react";
import { InstagramIcon, XTwitterIcon, FacebookIcon, LinkedInIcon } from "@/components/SocialIcons";

export default function Footer() {
  return (
    <footer className="bg-[#1D2B45] text-white pt-12 pb-16">
      <div className="w-full max-w-[1720px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10">
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-[#2B3C5C]">
          {/* Left Column: Brand & Disclaimer (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <Link
              href="/"
              className="bg-white px-3 py-1.5 rounded-md inline-flex items-center shadow-xs hover:opacity-95 transition-opacity cursor-pointer"
              title="Three Points London - Return to Home"
            >
              <img
                src="/logo.png"
                alt="Three Points London"
                className="h-6 w-auto object-contain cursor-pointer"
              />
            </Link>

            {/* Social Media Links with Genuine SVGs */}
            <div className="flex items-center gap-2 pt-2">
              <a
                href="https://x.com/threepointsldn"
                target="_blank"
                rel="noopener noreferrer"
                title="Follow on X"
                className="w-9 h-9 border border-gray-600 rounded-md flex items-center justify-center text-gray-300 hover:text-white hover:border-white hover:bg-black transition-all shadow-xs"
              >
                <XTwitterIcon size={15} />
              </a>
              <a
                href="https://www.instagram.com/threepointsldn/"
                target="_blank"
                rel="noopener noreferrer"
                title="Follow on Instagram"
                className="w-9 h-9 border border-gray-600 rounded-md flex items-center justify-center text-gray-300 hover:text-white hover:border-transparent hover:bg-gradient-to-tr hover:from-[#fdf497] hover:via-[#d6249f] hover:to-[#285AEB] transition-all shadow-xs"
              >
                <InstagramIcon size={16} />
              </a>
              <a
                href="https://www.linkedin.com/company/three-points-london/?viewAsMember=true"
                target="_blank"
                rel="noopener noreferrer"
                title="Follow on LinkedIn"
                className="w-9 h-9 border border-gray-600 rounded-md flex items-center justify-center text-gray-300 hover:text-white hover:border-[#0077B5] hover:bg-[#0077B5] transition-all shadow-xs"
              >
                <LinkedInIcon size={15} />
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=61593299046718"
                target="_blank"
                rel="noopener noreferrer"
                title="Follow on Facebook"
                className="w-9 h-9 border border-gray-600 rounded-md flex items-center justify-center text-gray-300 hover:text-white hover:border-[#1877F2] hover:bg-[#1877F2] transition-all shadow-xs"
              >
                <FacebookIcon size={15} />
              </a>
            </div>
          </div>

          {/* Right Columns: Desks & Trust (8 cols - exactly matching Mockup Image 3 & 4) */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6 text-xs text-left items-start">
            {/* 1. ARSENAL */}
            <div>
              <h3 className="font-extrabold uppercase tracking-wider text-white mb-3 text-[11px]">
                <Link href="/arsenal" className="inline-flex items-center gap-1.5 hover:text-gray-300 transition-colors">
                  <span className="w-2 h-[2px] bg-[#E8192C]"></span>
                  <span>ARSENAL</span>
                </Link>
              </h3>
              <ul className="space-y-2 text-gray-300 font-medium">
                <li>
                  <Link href="/arsenal/news" className="hover:text-white transition-colors">
                    News
                  </Link>
                </li>
                <li>
                  <Link href="/arsenal/transfers" className="hover:text-white transition-colors">
                    Transfers
                  </Link>
                </li>
                <li>
                  <Link href="/arsenal/matchday" className="hover:text-white transition-colors">
                    Matchday
                  </Link>
                </li>
                <li>
                  <Link href="/arsenal/features" className="hover:text-white transition-colors">
                    Features
                  </Link>
                </li>
              </ul>
            </div>

            {/* 2. CHELSEA */}
            <div>
              <h3 className="font-extrabold uppercase tracking-wider text-white mb-3 text-[11px]">
                <Link href="/chelsea" className="inline-flex items-center gap-1.5 hover:text-gray-300 transition-colors">
                  <span className="w-2 h-[2px] bg-[#1C6BB0]"></span>
                  <span>CHELSEA</span>
                </Link>
              </h3>
              <ul className="space-y-2 text-gray-300 font-medium">
                <li>
                  <Link href="/chelsea/news" className="hover:text-white transition-colors">
                    News
                  </Link>
                </li>
                <li>
                  <Link href="/chelsea/transfers" className="hover:text-white transition-colors">
                    Transfers
                  </Link>
                </li>
                <li>
                  <Link href="/chelsea/matchday" className="hover:text-white transition-colors">
                    Matchday
                  </Link>
                </li>
                <li>
                  <Link href="/chelsea/features" className="hover:text-white transition-colors">
                    Features
                  </Link>
                </li>
              </ul>
            </div>

            {/* 3. TOTTENHAM */}
            <div>
              <h3 className="font-extrabold uppercase tracking-wider text-white mb-3 text-[11px]">
                <Link href="/tottenham" className="inline-flex items-center gap-1.5 hover:text-gray-300 transition-colors">
                  <span className="w-2 h-[2px] bg-[#24376B]"></span>
                  <span>TOTTENHAM</span>
                </Link>
              </h3>
              <ul className="space-y-2 text-gray-300 font-medium">
                <li>
                  <Link href="/tottenham/news" className="hover:text-white transition-colors">
                    News
                  </Link>
                </li>
                <li>
                  <Link href="/tottenham/transfers" className="hover:text-white transition-colors">
                    Transfers
                  </Link>
                </li>
                <li>
                  <Link href="/tottenham/matchday" className="hover:text-white transition-colors">
                    Matchday
                  </Link>
                </li>
                <li>
                  <Link href="/tottenham/features" className="hover:text-white transition-colors">
                    Features
                  </Link>
                </li>
              </ul>
            </div>

            {/* 4. ABOUT (Matching Mockup Image 3 & 4) */}
            <div>
              <h3 className="font-extrabold uppercase tracking-wider text-white mb-3 text-[11px]">
                ABOUT
              </h3>
              <ul className="space-y-2 text-gray-300 font-medium">
                <li>
                  <Link href="/about" className="hover:text-white transition-colors">
                    Who We Are
                  </Link>
                </li>
                <li>
                  <Link href="/about/vision" className="hover:text-white transition-colors">
                    Founder's Vision
                  </Link>
                </li>
                <li>
                  <Link href="/editorial-standards" className="hover:text-white transition-colors">
                    Editorial Standards
                  </Link>
                </li>
                <li>
                  <Link href="/corrections" className="hover:text-white transition-colors">
                    Corrections
                  </Link>
                </li>
              </ul>
            </div>

            {/* 5. CONTACT (Matching Mockup Image 3 & 4) */}
            <div>
              <h3 className="font-extrabold uppercase tracking-wider text-white mb-3 text-[11px]">
                CONTACT
              </h3>
              <ul className="space-y-2 text-gray-300 font-medium">
                <li>
                  <Link href="/contact/advertise" className="hover:text-white transition-colors">
                    Advertise
                  </Link>
                </li>
                <li>
                  <Link href="/contact/write" className="hover:text-white transition-colors">
                    Write For Us
                  </Link>
                </li>
                <li>
                  <Link href="/contact/feedback" className="hover:text-white transition-colors">
                    Editorial Feedback
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Metadata & Legal Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] text-gray-400">
          <div>
            <p>© 2026 Three Points London Ltd. Registered in England & Wales.</p>
            <p className="text-gray-500 mt-0.5">Built in London. Written for everywhere.</p>
          </div>

          <div className="flex items-center gap-5 font-semibold">
            <Link href="/editorial-standards" className="hover:text-white transition-colors">
              Privacy
            </Link>
            <Link href="/editorial-standards" className="hover:text-white transition-colors">
              Cookies
            </Link>
            <Link href="/editorial-standards" className="hover:text-white transition-colors">
              Terms
            </Link>
            <Link href="/editorial-standards" className="hover:text-white transition-colors">
              Accessibility
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
