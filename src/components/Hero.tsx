import { motion } from 'framer-motion';
import { getTranslations, CONTACT_DATA } from '../constants';
import { Terminal, Database, Server, FileDown } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import DecryptedText from './DecryptedText';
import TextType from './TextType';

export default function Hero() {
  const { lang } = useLanguage();
  const { STATIC, USER_INFO, BACKROOMS } = getTranslations(lang);

  return (
    <section id="hero" className="w-full min-h-[100dvh] flex flex-col justify-center items-center px-6 py-20 relative overflow-hidden">
      {/* Tech Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#2A2A2A_1px,transparent_1px),linear-gradient(to_bottom,#2A2A2A_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_10%,transparent_100%)] opacity-25 pointer-events-none" />
      
      <div className="w-full max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center z-10 mt-12">
        
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex flex-col gap-6"
        >
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 border border-[#2A2A2A] bg-[#1E1E1E] w-fit">
            <span className="ctfd-status online" />
            <span className="ctfd-eyebrow !m-0">{STATIC.systemOnline}</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl tracking-tight text-[#EAEAEA] leading-[1.15] display-font">
            <DecryptedText
              text={STATIC.building}
              animateOn="view"
              speed={75}
              maxIterations={18}
              sequential
              revealDirection="start"
              characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ01"
              className=""
              encryptedClassName="text-[#4AF626]/40"
            />
            <br />
            <span className="text-[#7B95B5]">
              <DecryptedText
                text={STATIC.scalable}
                animateOn="view"
                speed={75}
                maxIterations={22}
                sequential
                revealDirection="start"
                characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ01"
                className="text-[#7B95B5]"
                encryptedClassName="text-[#7B95B5]/30"
              />
            </span>
            <br />
            <DecryptedText
              text={STATIC.systems}
              animateOn="view"
              speed={75}
              maxIterations={25}
              sequential
              revealDirection="start"
              characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ01"
              className=""
              encryptedClassName="text-[#4AF626]/40"
            />
          </h1>
          
          <p className="text-base text-[#8E8E8E] tech-font max-w-lg mt-2 leading-relaxed">
            {STATIC.iam} <span className="text-[#EAEAEA] font-bold">{USER_INFO.name}</span>. <br />
            {USER_INFO.role_desc}
          </p>
          
          <div className="flex flex-wrap items-center gap-3 mt-4">
            <a
              href="#projects"
              className="btn-tactical btn-primary"
            >
              {STATIC.deploymentsBtn}
            </a>
            <a
              href={CONTACT_DATA.links.find(l => l.label === 'Email')?.url || '#'}
              className="btn-tactical"
            >
              {STATIC.contactBtn}
            </a>
            <a
              href={USER_INFO.cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-tactical !inline-flex items-center gap-2"
            >
              <FileDown size={14} />
              {STATIC.downloadCvDevops}
            </a>
            <a
              href={USER_INFO.cvBackendUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-tactical !inline-flex items-center gap-2"
            >
              <FileDown size={14} />
              {STATIC.downloadCvBackend}
            </a>
          </div>
        </motion.div>

        {/* Terminal Window Graphic */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: "easeOut", delay: 0.1 }}
          className="w-full relative"
        >
          <div className="border border-[#2A2A2A] bg-[#1E1E1E]">
            {/* Terminal Header */}
            <div className="flex items-center px-4 py-3 border-b border-[#2A2A2A] bg-[#303030]">
              <div className="flex gap-2">
                <div className="w-2.5 h-2.5 bg-[#FF2A2A]" />
                <div className="w-2.5 h-2.5 bg-[#FFB000]" />
                <div className="w-2.5 h-2.5 bg-[#4AF626]" />
              </div>
              <div className="mx-auto flex items-center gap-2 text-[#8E8E8E] text-xs tech-font">
                <Terminal size={14} /> root@server:~
              </div>
            </div>
            {/* Terminal Body */}
            <div className="p-6 tech-font text-sm leading-loose bg-[#0A0A0A]">
              <div className="ctfd-prompt">./fetch_profile.sh</div>
              <div className="text-[#EAEAEA] mt-2">
                <span className="text-[#4AF626]">{STATIC.loadingInfra}</span> <br />
                <span className="text-[#8E8E8E]">[OK]</span> {STATIC.protocolsOk} <br />
                <span className="text-[#8E8E8E]">[OK]</span> {STATIC.dbOk} <br />
                <span className="text-[#8E8E8E]">[OK]</span> {STATIC.securityOk} <br />
                <a
                  href="#contact"
                  className="inline-block mt-1 text-xs text-[#FFB000]/85 hover:text-[#FFB000] no-underline transition-colors"
                >
                  [HINT] {BACKROOMS.heroHint}
                </a>
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <div className="flex items-center gap-3 text-[#EAEAEA]">
                  <Server size={16} className="text-[#7B95B5]" /> 
                  <span>{STATIC.gpaPrefix}: {USER_INFO.gpa} | {STATIC.year} {USER_INFO.year}</span>
                </div>
                <div className="flex items-center gap-3 text-[#EAEAEA]">
                  <Database size={16} className="text-[#7B95B5]" /> 
                  <span>{USER_INFO.passions}</span>
                </div>
              </div>
              <div className="mt-4 flex items-center">
                <span className="text-[#4AF626] mr-2">&gt;</span>
                <TextType
                  texts={[
                    'docker compose up -d',
                    'kubectl get pods --all-namespaces',
                    'go test ./...',
                    'terraform plan',
                    'git push origin main',
                  ]}
                  typingSpeed={60}
                  deletingSpeed={35}
                  pauseDuration={2000}
                  showCursor
                  cursorCharacter="▌"
                  cursorBlinkDuration={0.6}
                  className="text-[#EAEAEA]"
                  cursorClassName="text-[#4AF626]"
                />
              </div>
            </div>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
