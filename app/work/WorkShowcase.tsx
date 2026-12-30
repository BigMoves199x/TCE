"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  clients, projects, workCategories,
  type WorkCategory, type WorkProject,
} from "./work-data";
import styles from "./work.module.css";

const previewLabels = ["Branding", "Technology", "Print & Media", "Consulting", "Creative Experiences"];
const previewProjects: WorkProject[] = [
  { id:"demo-brand", title:"Brand identity", client:"Layout preview", category:"Branding", summary:"Preview of the brand case study layout.", services:["Identity", "Visual direction"], image:"", featured:true },
  { id:"demo-web", title:"Digital experience", client:"Layout preview", category:"Web & Technology", summary:"Preview of a completed website case study.", services:["Design", "Development"], image:"" },
  { id:"demo-print", title:"Campaign & print", client:"Layout preview", category:"Media & Print", summary:"Preview of a creative production case study.", services:["Campaign", "Print design"], image:"" },
];
const isDev = process.env.NODE_ENV !== "production";
const visibleProjects = projects.length ? projects : isDev ? previewProjects : [];
const isProjectPreview = projects.length === 0 && isDev;
const orbitItems = clients.length ? clients.slice(0,8).map(c => ({ name:c.name, logo:c.logo })) : isDev ? previewLabels.map(name => ({ name, logo:"" })) : [];
const colors = ["#03CEA4", "#EAC435", "#FB4D3D", "#345995"];
const dotCount = 96;
const dots = Array.from({ length: dotCount }, (_, i) => {
  const t = i / (dotCount - 1);
  const angle = t * Math.PI * 5.3;
  const radius = 5 + t * 42;
  return {
    left: 50 + Math.cos(angle) * radius,
    top: 50 + Math.sin(angle) * radius * 0.84,
    opacity: 0.12 + t * 0.4,
    size: i % 7 === 0 ? 4 : 2,
  };
});

function Orbit() {
  const stage = useRef<HTMLDivElement>(null);
  const nodes = useRef<HTMLDivElement[]>([]);
  const tween = useRef<gsap.core.Tween | null>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (!stage.current) return;
    const element = stage.current;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReduced(media.matches);
    updatePreference();
    media.addEventListener("change", updatePreference);

    const size = { w: element.clientWidth, h: element.clientHeight };
    const phase = { value: 0 };
    function draw() {
      const total = Math.max(1, orbitItems.length);
      nodes.current.forEach((node, index) => {
        if (!node) return;
        const arc = index * (Math.PI * 2 / total) + phase.value;
        const radius = 0.68 + (index % 3) * 0.12;
        const depth = (Math.sin(arc) + 1) / 2;
        const x = Math.cos(arc) * size.w * 0.39 * radius;
        const y = Math.sin(arc) * size.h * 0.34 * radius;
        node.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) scale(${0.86 + 0.14 * depth})`;
        node.style.zIndex = String(3 + Math.round(depth * 8));
      });
    }
    const observer = new ResizeObserver(() => {
      size.w = element.clientWidth;
      size.h = element.clientHeight;
      draw();
    });
    observer.observe(element);
    draw();
    if (!media.matches && orbitItems.length) {
      tween.current = gsap.to(phase, {
        value: Math.PI * 2, duration: 32, repeat: -1,
        ease: "none", onUpdate: draw,
      });
    }

    return () => {
      observer.disconnect();
      tween.current?.kill();
      tween.current = null;
      media.removeEventListener("change", updatePreference);
    };
  }, [reduced]);

  useEffect(() => {
    if (paused || reduced) tween.current?.pause();
    else tween.current?.resume();
  }, [paused, reduced]);

  return (
    <div className={styles.orbitWrap}>
      <div ref={stage} className={styles.orbitStage} aria-hidden="true">
        <div className={styles.orbitGlow} />
        <div className={styles.rings}>
          <i/><i/><i/><i/>
        </div>
        <div className={styles.dots} style={paused ? {animationPlayState:"paused"} : undefined}>
          {dots.map((dot,i) => <span key={i} style={{left:`${dot.left}%`,top:`${dot.top}%`,width:dot.size,height:dot.size,opacity:dot.opacity,background:colors[i%colors.length]}} />)}
        </div>
        <div className={styles.core}><strong>TCE<span>.</span></strong><small>CREATIVE / TECHNOLOGY</small></div>
        {orbitItems.map((item,index) => (
          <div key={item.name} ref={node => { if(node) nodes.current[index] = node; }}
            className={styles.logoTile}
            style={{borderColor:colors[index%colors.length]+"70"}}>
            {item.logo ? <Image src={item.logo} alt="" fill sizes="120px" className={styles.logoImage}/> : <span>{item.name}</span>}
          </div>
        ))}
      </div>
      {!reduced && (
        <button type="button" className={styles.pause} onClick={()=>setPaused(v=>!v)} aria-label={paused?"Resume logo motion":"Pause logo motion"} aria-pressed={paused}>
          {paused ? <Play size={15}/> : <Pause size={15}/>} {paused?"Resume motion":"Pause motion"}
        </button>
      )}
      {!clients.length && isDev && <p className={styles.previewNote}>Motion preview — replace the service labels with client logos.</p>}
    </div>
  );
}

function ProjectCard({project,index}:{project:WorkProject;index:number}) {
  const accent = colors[index%colors.length];
  return (
    <article data-project className={styles.projectCard}>
      <div className={styles.projectMedia} style={{"--accent":accent} as React.CSSProperties}>
        {project.image ? <Image src={project.image} alt={project.title+" project"} fill sizes="(max-width: 800px) 100vw, 52vw" className={styles.projectImage}/> :
          <div className={styles.previewArt} aria-hidden="true"><span/><span/><span/><b>{project.category}</b></div>}
        {project.featured && <span className={styles.featured}>Featured</span>}
        {isProjectPreview && <span className={styles.demoTag}>Preview</span>}
      </div>
      <div className={styles.projectBody}>
        <div className={styles.projectMeta}><span style={{color:accent}}>{project.category}</span>{project.year && <span>{project.year}</span>}</div>
        <h3>{project.title}</h3>
        <p className={styles.clientName}>{project.client}</p>
        <p>{project.summary}</p>
        <ul className={styles.services}>{project.services.map(service=><li key={service}>{service}</li>)}</ul>
        {project.href && <a className={styles.caseLink} href={project.href} target="_blank" rel="noopener noreferrer">View project <ArrowUpRight size={17}/></a>}
      </div>
    </article>
  );
}

export default function WorkShowcase() {
  const root = useRef<HTMLElement>(null);
  const [category,setCategory] = useState<"All" | WorkCategory>("All");
  const filtered = useMemo(()=>visibleProjects.filter(p=>category==="All"||p.category===category),[category]);
  const categories = workCategories.filter(c=>visibleProjects.some(p=>p.category===c));

  useEffect(()=>{
    if (!root.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)",()=>{
      const ctx=gsap.context(()=>{
        gsap.from("[data-hero-line]",{y:35,opacity:0,duration:0.8,stagger:0.14,ease:"power3.out",clearProps:"transform,opacity"});
        gsap.from("[data-orbit]",{scale:0.92,opacity:0,duration:1.1,ease:"power3.out",clearProps:"transform,opacity"});
        gsap.from("[data-spiral-rule]",{scaleX:0,transformOrigin:"left center",duration:1.0,scrollTrigger:{trigger:"[data-spiral-rule]",start:"top 90%",once:true},clearProps:"transform"});
      },root);
      return ()=>ctx.revert();
    });
    return ()=>media.revert();
  },[]);

  useEffect(()=>{
    if(!root.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const element = root.current;
    gsap.registerPlugin(ScrollTrigger);
    const ctx=gsap.context(()=>{
      const cards=gsap.utils.toArray<HTMLElement>("[data-project]",element);
      cards.forEach((card,index)=>{
        gsap.from(card,{
          y:52,rotation:index%2===0?-1.2:1.2,opacity:0,
          duration:0.75,ease:"power3.out",
          scrollTrigger:{trigger:card,start:"top 94%",once:true},
          clearProps:"transform,opacity",
        });
      });
    },root);
    return ()=>ctx.revert();
  },[category]);

  return (
    <main ref={root} className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow} data-hero-line>THE CREATIVE EXPLORER / OUR WORK</p>
          <h1 data-hero-line>Ideas into<br/> <em>impact.</em></h1>
          <p className={styles.heroDescription} data-hero-line>Explore our work across creativity, technology and business. From brand identities to digital experiences and creative projects.</p>
          <a href="#completed-work" className={styles.primary} data-hero-line>Explore our work <ArrowDownRight size={19}/></a>
        </div>
        <div data-orbit><Orbit/></div>
      </section>

      {clients.length > 0 && <section aria-labelledby="clients-heading" className={styles.clients}>
        <h2 id="clients-heading">Businesses we've worked with</h2>
        <ul>{clients.map(c=><li key={c.name}><div className={styles.clientLogo}><Image src={c.logo} alt="" fill sizes="120px" className={styles.logoImage}/></div>{c.website ? <a href={c.website} target="_blank" rel="noopener noreferrer">{c.name}<ArrowUpRight size={13}/></a> : c.name}</li>)}</ul>
      </section>}

      <section id="completed-work" className={styles.projects}>
        <div data-spiral-rule className={styles.rule}/>
        <header className={styles.sectionHeader}>
          <div><p className={styles.eyebrow}>PORTFOLIO</p><h2>Selected work</h2></div>
          <p>Creative thinking. Practical execution.</p>
        </header>
        {visibleProjects.length > 0 && <>
          <div role="group" aria-label="Filter projects" className={styles.filters}>
            {(["All",...categories] as const).map(option=><button type="button" key={option} aria-pressed={category===option} onClick={()=>setCategory(option)} className={category===option?styles.selected:""}>{option}</button>)}
          </div>
          {isProjectPreview && <p className={styles.previewNote}>Development preview only — these are not client projects.</p>}
          <div className={styles.projectGrid}>{filtered.map((project,index)=><ProjectCard key={project.id} project={project} index={index}/>)}</div>
        </>}
        {visibleProjects.length===0 && <p className={styles.previewNote}>Our portfolio is being updated.</p>}
      </section>
      <section className={styles.cta}>
        <div className={styles.ctaSpiral} aria-hidden="true"><i/><i/><i/><i/></div>
        <div><p className={styles.eyebrow}>WORK WITH TCE</p><h2>Let's build something.</h2></div>
        <Link href="/contact" className={styles.primary}>Start a project <ArrowUpRight size={19}/></Link>
      </section>
    </main>
  );
}
