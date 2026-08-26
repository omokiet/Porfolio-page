import { motion } from 'framer-motion';
import { getTranslations, CONTACT_DATA } from '../constants';
import { Terminal, Database, Server } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import DecryptedText from './DecryptedText';
import TextType from './TextType';

export default function Hero() {
  const { lang } = useLanguage();
  const { STATIC, USER_INFO } = getTranslations(lang);

  return (
    <section id="hero" className="w-full min-h-[100dvh] flex flex-col justify-center items-center px-6 py-20 relative overflow-hidden">
      {/* Tech Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_10%,transparent_100%)] opacity-20 pointer-events-none" />
      
      <div className="w-full max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center z-10 mt-12">
        
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="flex flex-col gap-6"
        >

          
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-white leading-[1.1] display-font">
            <DecryptedText
              text={STATIC.building}
              animateOn="view"
              speed={75}
              maxIterations={18}
              sequential
              revealDirection="start"
              characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ01"
              className=""
              encryptedClassName="text-sky-400/40"
            />
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-blue-600">
              <DecryptedText
                text={STATIC.scalable}
                animateOn="view"
                speed={75}
                maxIterations={22}
                sequential
                revealDirection="start"
                characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ01"
                className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-blue-600"
                encryptedClassName="text-sky-400/30"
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
              encryptedClassName="text-sky-400/40"
            />
          </h1>
          
          <p className="text-lg text-slate-400 font-light max-w-lg mt-2 leading-relaxed">
            {STATIC.iam} <span className="text-white font-medium">{USER_INFO.name}</span>. <br />
            {USER_INFO.role_desc}
          </p>
          
          <div className="flex flex-wrap items-center gap-4 mt-4">
            <a
              href="#projects"
              className="inline-flex items-center justify-center px-8 py-3.5 bg-sky-500 text-white font-medium text-sm rounded-lg hover:bg-sky-400 hover:shadow-[0_0_20px_rgba(14,165,233,0.4)] transition-all duration-300"
            >
              {STATIC.deploymentsBtn}
            </a>
            <a
              href={CONTACT_DATA.links.find(l => l.label === 'Email')?.url || '#'}
              className="inline-flex items-center justify-center px-8 py-3.5 bg-transparent text-white font-medium text-sm rounded-lg border border-slate-700 hover:bg-slate-800 hover:border-slate-500 transition-all duration-300"
            >
              {STATIC.contactBtn}
            </a>
          </div>
        </motion.div>

        {/* Terminal Window Graphic */}
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
          className="w-full relative"
        >
          <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#070b14] shadow-2xl shadow-sky-900/20">
            {/* Terminal Header */}
            <div className="flex items-center px-4 py-3 border-b border-slate-800 bg-slate-900/50">
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
              </div>
              <div className="mx-auto flex items-center gap-2 text-slate-500 text-xs font-mono">
                <Terminal size={14} /> root@server:~
              </div>
            </div>
            {/* Terminal Body */}
            <div className="p-6 font-mono text-sm leading-loose">
              <div className="text-sky-400">$ ./fetch_profile.sh</div>
              <div className="text-slate-300 mt-2">
                <span className="text-emerald-400">{STATIC.loadingInfra}</span> <br />
                <span className="text-slate-500">[OK]</span> {STATIC.protocolsOk} <br />
                <span className="text-slate-500">[OK]</span> {STATIC.dbOk} <br />
                <span className="text-slate-500">[OK]</span> {STATIC.securityOk} <br />
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <div className="flex items-center gap-3 text-slate-300">
                  <Server size={16} className="text-sky-400" /> 
                  <span>{STATIC.gpaPrefix}: {USER_INFO.gpa} | {STATIC.year} {USER_INFO.year}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-300">
                  <Database size={16} className="text-sky-400" /> 
                  <span>{USER_INFO.passions}</span>
                </div>
              </div>
              <div className="mt-4 flex items-center">
                <span className="text-sky-400 mr-2">$</span>
                <TextType
                  texts={[
                    'docker compose up -d',
                    'kubectl get pods --all-namespaces',
                    'ansible-playbook deploy.yml',
                    'terraform apply -auto-approve',
                    'git push origin main',
                  ]}
                  typingSpeed={60}
                  deletingSpeed={35}
                  pauseDuration={2000}
                  showCursor
                  cursorCharacter="▌"
                  cursorBlinkDuration={0.6}
                  className="text-slate-300"
                  cursorClassName="text-slate-400"
                />
              </div>
            </div>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
