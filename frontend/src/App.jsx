import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, XAxis, Tooltip } from 'recharts'
import {
  Search, Wallet, Bell, LogOut, ShieldCheck, Wrench, HeartPulse, GraduationCap,
  ReceiptText, Sparkles, ArrowRight, CheckCircle2, LayoutDashboard, CalendarDays,
  Star, ChevronDown, Menu, Play, Users, BriefcaseBusiness, TrendingUp, MapPin,
  Clock3, CircleDollarSign, Settings, MessageSquareText, UserRound, Home,
  Building2, FileCheck2, SlidersHorizontal, Plus, ChevronRight, LockKeyhole,
  Eye, Facebook, Instagram, Linkedin, Mail, Phone, ArrowLeft, Zap, House,
  Stethoscope
} from 'lucide-react'
import { io } from 'socket.io-client'
import api from './services/api'
import { useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'

const serviceImages = {
  'Home Services': 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=85',
  'Health & Wellness': 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85',
  'Education & Tutoring': 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=85',
  'Utility Bills': 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=900&q=85',
  'Other Everyday Services': 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85',
}
const acRepairImage = 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=900&q=85'
const fallbackImage = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600"><rect width="900" height="600" fill="#eaf1ec"/><path d="M340 350h220v140H340zM315 350l135-120 135 120" fill="none" stroke="#087f68" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><circle cx="450" cy="405" r="28" fill="#d6aa55"/></svg>')}`

function getServiceImage(service) {
  if (service.image) return service.image
  if (/ac|air conditioner/i.test(service.name)) return acRepairImage
  return serviceImages[service.category] || serviceImages['Other Everyday Services']
}

function fallbackServiceImage(event) {
  event.currentTarget.onerror = null
  event.currentTarget.src = fallbackImage
}

const categories = [
  { name: 'Home Services', icon: Wrench, text: 'Cleaning, plumbing and repairs' },
  { name: 'Health & Wellness', icon: HeartPulse, text: 'Care in the comfort of home' },
  { name: 'Education & Tutoring', icon: GraduationCap, text: 'Expert teachers and tutors' },
  { name: 'Utility Bills', icon: ReceiptText, text: 'Quick and simple payments' },
  { name: 'Other Everyday Services', icon: Sparkles, text: 'More help for everyday life' },
]

function Logo({ compact = false }) {
  return <Link className={`logo ${compact ? 'logo-compact' : ''}`} to="/" aria-label="Sahulat home">
    <img className="logo-mark" src="/sahulat-logo.svg" alt="" /><span className="logo-word">SAHULAT</span>
  </Link>
}

function Navbar() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <header className={`public-navbar ${scrolled ? 'public-navbar-scrolled' : ''}`}>
      <Logo />
      <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation"><Menu size={22}/></button>
      <nav className={open ? 'public-nav open' : 'public-nav'}>
        <Link to="/" onClick={() => setOpen(false)}>Home</Link>
        <Link to="/services" onClick={() => setOpen(false)}>Services</Link>
        <a href="#how-it-works" onClick={() => setOpen(false)}>How It Works</a>
        <a href="#why-sahulat" onClick={() => setOpen(false)}>About Us</a>
        <a href="#testimonials" onClick={() => setOpen(false)}>Testimonials</a>
        <a href="#faq" onClick={() => setOpen(false)}>FAQ</a>
      </nav>
      <div className="public-actions">
        <button className="language-button">EN <ChevronDown size={14}/></button>
        {user ? <Link className="nav-login" to={`/${user.role}/dashboard`}>Dashboard</Link> : <Link className="nav-login" to="/login">Login</Link>}
        <Link className="nav-signup" to="/register">Sign Up</Link>
      </div>
    </header>
  )
}

function Landing() {
  const [testimonial, setTestimonial] = useState(0)
  const [heroSearch, setHeroSearch] = useState('')
  const navigate = useNavigate()
  const reducedMotion = useReducedMotion()
  const testimonials = [
    { quote: 'Sahulat found me a reliable AC technician within an hour. Booking and payment were completely effortless.', name: 'Saima Khan', city: 'Karachi', initials: 'SK' },
    { quote: 'The live tracking gave me complete peace of mind. I knew exactly when my tutor would arrive.', name: 'Ahmed Raza', city: 'Lahore', initials: 'AR' },
    { quote: 'Professional providers, clear pricing and a beautiful app. It has made managing home services so easy.', name: 'Fatima Ali', city: 'Islamabad', initials: 'FA' },
  ]
  const featured = [
    { name: 'Deep Home Cleaning', category: 'Home Services', price: 2499, image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=85' },
    { name: 'AC Repair & Service', category: 'Home Services', price: 1799, image: acRepairImage },
    { name: 'Home Physiotherapy', category: 'Healthcare', price: 2999, image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85' },
  ]
  const handleHeroMove = (event) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - .5
    const y = (event.clientY - rect.top) / rect.height - .5
    event.currentTarget.style.setProperty('--mx', `${x * 14}px`)
    event.currentTarget.style.setProperty('--my', `${y * 10}px`)
  }
  const resetHeroMove = (event) => {
    event.currentTarget.style.setProperty('--mx', '0px')
    event.currentTarget.style.setProperty('--my', '0px')
  }
  return (
    <>
      <Navbar />
      <main>
        <section className="sahulat-hero" onMouseMove={handleHeroMove} onMouseLeave={resetHeroMove}>
          <div className="sahulat-sky-glow"></div>
          <div className="sahulat-cloud cloud-a"></div><div className="sahulat-cloud cloud-b"></div><div className="sahulat-cloud cloud-c"></div>
          <div className="city-horizon" aria-hidden="true">
            <div className="city-building tower-a"></div><div className="city-building tower-b"></div><div className="city-building tower-c"></div>
            <div className="city-building tower-d"></div><div className="city-building tower-e"></div>
            <div className="city-tree tree-a"></div><div className="city-tree tree-b"></div><div className="city-tree tree-c"></div><div className="city-tree tree-d"></div>
          </div>
          <div className="hero-gold-trails" aria-hidden="true"><span></span><span></span><span></span></div>
          <div className="hero-particles" aria-hidden="true">{Array.from({length:18}).map((_,i)=><i key={i}></i>)}</div>

          {[
            {className:'card-home',icon:House,title:'Home',subtitle:'Services'},
            {className:'card-health',icon:Stethoscope,title:'Healthcare',subtitle:'Care at home'},
            {className:'card-tutor',icon:GraduationCap,title:'Tutoring',subtitle:'Learn locally'},
            {className:'card-bills',icon:ReceiptText,title:'Utility',subtitle:'Bills'},
          ].map((card,index)=><motion.div key={card.className} className={`sahulat-service-card ${card.className}`} initial={reducedMotion?false:{opacity:0,scale:.82,y:30}} animate={reducedMotion?{opacity:1,scale:1,y:0}:{opacity:1,scale:1,y:0,rotateY:index%2===0?8:-8,rotateZ:index%2===0?-3:3}} transition={{delay:reducedMotion?0:.35+index*.12,duration:reducedMotion?0:.7,ease:[.22,1,.36,1]}} whileHover={reducedMotion?undefined:{y:-12,rotateY:0,rotateZ:0,scale:1.04}}>
            <div className="service-card-visual"><card.icon size={38} strokeWidth={1.7}/></div>
            <div className="service-card-label"><strong>{card.title}</strong>{card.subtitle&&<small>{card.subtitle}</small>}<span><ArrowRight size={15}/></span></div>
          </motion.div>)}

          {[
            {className:'orbit-card orbit-plumbing',icon:Wrench,label:'Plumbing'},
            {className:'orbit-card orbit-electric',icon:Sparkles,label:'Electrician'},
            {className:'orbit-card orbit-ac',icon:Building2,label:'AC Repair'},
            {className:'orbit-card orbit-clean',icon:Sparkles,label:'Cleaning'},
            {className:'orbit-card orbit-beauty',icon:Star,label:'Beauty'},
            {className:'orbit-card orbit-transport',icon:MapPin,label:'Transport'},
            {className:'orbit-card orbit-grocery',icon:ReceiptText,label:'Grocery'},
          ].map((card,index)=><motion.div key={card.className} className={card.className} animate={reducedMotion?{y:0}:{y:[0,index%2?-7:7,0]}} transition={reducedMotion?{duration:0}:{duration:4+index*.25,repeat:Infinity,ease:'easeInOut'}}><card.icon size={17}/><span>{card.label}</span></motion.div>)}

          <div className="sahulat-hero-center">
            <motion.h1 initial={reducedMotion?false:{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:reducedMotion?0:.12,duration:reducedMotion?0:.75}}>Everyday Needs,<br/><em>One Smart Solution.</em></motion.h1>
            <motion.p initial={reducedMotion?false:{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:reducedMotion?0:.28,duration:reducedMotion?0:.7}}>Discover trusted professionals, book everyday services,<br/>and manage everything effortlessly with Sahulat.</motion.p>
            <motion.form className="reference-search" initial={reducedMotion?false:{opacity:0,y:18,scale:.96}} animate={{opacity:1,y:0,scale:1}} transition={{delay:reducedMotion?0:.42,duration:reducedMotion?0:.65}} onSubmit={(event)=>{event.preventDefault();navigate(heroSearch.trim()?`/services?search=${encodeURIComponent(heroSearch.trim())}`:'/services')}}>
              <Search size={21}/>
              <input value={heroSearch} onChange={(event)=>setHeroSearch(event.target.value)} placeholder="Search services..." aria-label="Search services"/>
              <motion.button type="submit" whileHover={reducedMotion?undefined:{scale:1.06}} whileTap={reducedMotion?undefined:{scale:.94}} aria-label="Search"><ArrowRight size={20}/></motion.button>
            </motion.form>
          </div>

          <div className="emblem-stage" aria-label="Sahulat 3D emblem">
            <div className="emblem-orbit emblem-orbit--one"></div><div className="emblem-orbit emblem-orbit--two"></div><div className="emblem-orbit emblem-orbit--three"></div>
            <motion.div className="emblem-platform" animate={reducedMotion?{y:0}:{y:[0,-5,0]}} transition={reducedMotion?{duration:0}:{duration:5,repeat:Infinity,ease:'easeInOut'}}>
              <div className="emblem-platform-ring"></div>
              <motion.div className="sahulat-emblem" animate={reducedMotion?{y:0}:{y:[0,-4,0]}} transition={reducedMotion?{duration:0}:{duration:3.8,repeat:Infinity,ease:'easeInOut'}}><Home size={54} strokeWidth={2.2}/></motion.div>
            </motion.div>
          </div>

          <motion.div className="reference-trust-bar" initial={{opacity:0,y:28}} animate={{opacity:1,y:0}} transition={{delay:.75,duration:.65}}>
            <div><ShieldCheck size={21}/><strong>Trusted Services</strong></div><i></i>
            <div><LockKeyhole size={21}/><strong>Secure Payments</strong></div><i></i>
            <motion.div animate={reducedMotion?{scale:1}:{scale:[1,1.04,1]}} transition={reducedMotion?{duration:0}:{duration:2.6,repeat:Infinity}}><Zap size={21} fill="currentColor"/><strong>Fast &amp; Reliable</strong></motion.div>
          </motion.div>
        </section>
        <section className="premium-categories">
          <div className="premium-section-heading"><div><span>EXPLORE SERVICES</span><h2>Everything you need,<br/><em>all in one place.</em></h2></div><Link to="/services">View all services <ArrowRight size={17}/></Link></div>
          <div className="premium-category-grid">
            {[
              { name:'Home Services', icon:Wrench, text:'Cleaning, repairs and maintenance', image:'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=700&q=85' },
              { name:'Healthcare', icon:HeartPulse, text:'Trusted health and wellness support', image:'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=700&q=85' },
              { name:'Education & Tutoring', icon:GraduationCap, text:'Expert tutors for every subject', image:'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=700&q=85' },
              { name:'Utility Bills', icon:ReceiptText, text:'Simple, organized everyday payments', image:'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=700&q=85' },
              { name:'Everyday Services', icon:Sparkles, text:'More help when life gets busy', image:'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=700&q=85' },
            ].map((item,index)=><motion.article className="premium-category-card" key={item.name} initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.25}} transition={{delay:index*.07}} whileHover={{y:-8,rotateX:2,rotateY:index%2?2:-2}}>
              <img src={item.image} alt={item.name}/><div className="category-image-shade"></div><div className="category-card-content"><span><item.icon size={18}/></span><h3>{item.name}</h3><p>{item.text}</p><Link to="/services" aria-label={`Explore ${item.name}`}><ArrowRight size={17}/></Link></div>
            </motion.article>)}
          </div>
        </section>

        <section className="premium-how" id="how-it-works">
          <div className="premium-section-heading centered"><div><span>HOW IT WORKS</span><h2>Three simple steps.<br/><em>One effortless experience.</em></h2></div></div>
          <div className="process-timeline">
            <div className="timeline-line"><motion.span initial={{width:'0%'}} whileInView={{width:'100%'}} viewport={{once:true}} transition={{duration:1.3}}></motion.span></div>
            {[
              {number:'01',icon:Search,title:'Discover a Service',text:'Search trusted professionals by category and location.'},
              {number:'02',icon:ShieldCheck,title:'Book a Professional',text:'Choose a verified expert and confirm a convenient time.'},
              {number:'03',icon:Wallet,title:'Track and Pay Securely',text:'Follow every update and pay safely through your wallet.'},
            ].map((step,index)=><motion.article key={step.number} initial={{opacity:0,y:30}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:index*.18}}><div className="process-number">{step.number}</div><div className="process-icon"><step.icon size={28}/></div><h3>{step.title}</h3><p>{step.text}</p></motion.article>)}
          </div>
        </section>

        <section className="premium-why" id="why-sahulat">
          <motion.div className="why-visual" initial={{opacity:0,x:-35}} whileInView={{opacity:1,x:0}} viewport={{once:true}}><div className="why-orb"></div><div className="why-phone-card"><ShieldCheck size={38}/><strong>Identity verified</strong><span>Professional profile complete</span><div><i></i><i></i><i></i></div></div><div className="why-shield"><LockKeyhole size={30}/></div></motion.div>
          <motion.div className="why-copy" initial={{opacity:0,x:35}} whileInView={{opacity:1,x:0}} viewport={{once:true}}><span>WHY CHOOSE SAHULAT</span><h2>Trusted help.<br/><em>Designed around you.</em></h2><p>Every part of Sahulat is built to make everyday services feel safer, simpler and more dependable.</p><div className="why-list">
            <div><span><ShieldCheck/></span><div><strong>Verified Professionals</strong><p>Provider documents are reviewed before approval.</p></div></div>
            <div><span><Wallet/></span><div><strong>Secure Wallet Payments</strong><p>Clear balances and protected payment records.</p></div></div>
            <div><span><MapPin/></span><div><strong>Live Booking Tracking</strong><p>Stay informed from request to completion.</p></div></div>
          </div></motion.div>
        </section>

        <section className="premium-featured">
          <div className="premium-section-heading"><div><span>FEATURED SERVICES</span><h2>Popular with our customers</h2></div><Link to="/services">Browse all <ArrowRight size={17}/></Link></div>
          <div className="featured-grid">{featured.map((item,index)=><motion.article key={item.name} initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:index*.09}}><div className="featured-image"><img src={item.image} alt={item.name} onError={fallbackServiceImage}/><span><Star size={12} fill="currentColor"/> 4.9</span></div><div className="featured-body"><span>{item.category}</span><h3>{item.name}</h3><div><strong>From PKR {item.price.toLocaleString()}</strong><Link to="/services">Book Now</Link></div></div></motion.article>)}</div>
        </section>

        <section className="premium-safety">
          <motion.div initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true}}><span>TRUST &amp; SAFETY</span><h2>Carefully verified.<br/><em>Thoughtfully protected.</em></h2><p>We combine provider verification, secure access and transparent status updates so you can book with confidence.</p><Link to="/register">Join Sahulat <ArrowRight size={17}/></Link></motion.div>
          <div className="safety-points"><div><Eye/><strong>Document Review</strong><span>Every provider application is checked.</span></div><div><LockKeyhole/><strong>Account Security</strong><span>Protected sign-in and private records.</span></div><div><Bell/><strong>Real-Time Updates</strong><span>Immediate booking status notifications.</span></div></div>
        </section>

        <section className="premium-testimonials" id="testimonials">
          <div className="testimonial-heading"><div><span>CUSTOMER STORIES</span><h2>People feel the difference</h2></div><div className="testimonial-controls"><button aria-label="Previous testimonial" onClick={()=>setTestimonial(v=>(v-1+testimonials.length)%testimonials.length)}><ArrowLeft size={18}/></button><button aria-label="Next testimonial" onClick={()=>setTestimonial(v=(v+1)%testimonials.length)}><ArrowRight size={18}/></button></div></div>
          <motion.article key={testimonial} className="premium-testimonial-card" initial={{opacity:0,x:24}} animate={{opacity:1,x:0}}><div className="testimonial-stars">{[1,2,3,4,5].map(v=><Star key={v} size={16} fill="currentColor"/>)}</div><p>“{testimonials[testimonial].quote}”</p><div className="testimonial-person"><div>{testimonials[testimonial].initials}</div><strong>{testimonials[testimonial].name}<span>{testimonials[testimonial].city}</span></strong></div></motion.article>
          <div className="testimonial-dots">{testimonials.map((_,i)=><button key={i} className={i===testimonial?'active':''} onClick={()=>setTestimonial(i)} aria-label={`Show testimonial ${i+1}`}></button>)}</div>
        </section>

        <section className="premium-final-cta"><div className="cta-orb cta-orb-one"></div><div className="cta-orb cta-orb-two"></div><motion.div initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}}><span>READY WHEN YOU ARE</span><h2>Make everyday life<br/><em>feel effortless.</em></h2><p>Join Sahulat and find trusted help in just a few taps.</p><div><Link className="cta-primary" to="/register">Get Started <ArrowRight size={18}/></Link><Link className="cta-secondary" to="/services">Explore Services</Link></div></motion.div></section>

        <footer className="premium-footer" id="faq">
          <div className="footer-main"><div className="footer-brand"><Logo/><p>One app for the everyday services that keep life moving.</p><div className="footer-social"><a href="#facebook" aria-label="Facebook"><Facebook size={17}/></a><a href="#instagram" aria-label="Instagram"><Instagram size={17}/></a><a href="#linkedin" aria-label="LinkedIn"><Linkedin size={17}/></a></div></div><div><strong>Explore</strong><Link to="/services">Services</Link><a href="#how-it-works">How It Works</a><a href="#why-sahulat">About Us</a></div><div><strong>For Users</strong><Link to="/customer/dashboard">Customer Dashboard</Link><Link to="/provider/dashboard">Become a Provider</Link><Link to="/login">Sign in</Link></div><div><strong>Help</strong><a href="#faq">FAQs</a><a href="mailto:hello@sahulat.pk"><Mail size={14}/> hello@sahulat.pk</a><a href="tel:+923000000000"><Phone size={14}/> +92 300 0000000</a></div></div>
          <div className="footer-bottom"><span>© 2026 Sahulat. All rights reserved.</span><div><button>EN</button><button>UR</button></div></div>
        </footer>
      </main>
    </>
  )
}

function AuthPage({ mode }) {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name:'', email:'', password:'', confirmPassword:'', role:'customer', phone:'', rememberMe:false })
  const [error, setError] = useState('')
  const submit = async (event) => {
    event.preventDefault(); setError('')
    try {
      const user = mode === 'login' ? await login({ email: form.email, password: form.password, rememberMe: form.rememberMe }) : await register(form)
      navigate(`/${user.role}/dashboard`)
    } catch (e) { setError(e.response?.data?.message || 'Unable to continue') }
  }
  return (
    <div className="auth-page">
      <Link className="auth-back" to="/">← Back to Sahulat</Link>
      <Logo />
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-heading"><span>{mode === 'login' ? 'WELCOME BACK' : 'CREATE AN ACCOUNT'}</span><h1>{mode === 'login' ? 'Sign in to Sahulat' : 'Join Sahulat'}</h1></div>
        {error && <div className="alert">{error}</div>}
        {mode === 'register' && <>
          <label>Full name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required placeholder="Your name"/></label>
          <label>Phone number<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} required placeholder="+92 300 0000000"/></label>
          <label>I want to join as<select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="customer">Customer</option><option value="provider">Provider</option></select></label>
        </>}
        <label>Email address<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required placeholder="you@example.com"/></label>
        <label>Password<input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required minLength={8} placeholder="Minimum 8 characters"/></label>
        {mode === 'register' && <label>Confirm password<input type="password" value={form.confirmPassword} onChange={e=>setForm({...form,confirmPassword:e.target.value})} required minLength={8} placeholder="Re-enter your password"/></label>}
        {mode === 'login' && <div className="auth-options"><label><input type="checkbox" checked={form.rememberMe} onChange={e=>setForm({...form,rememberMe:e.target.checked})}/> Remember me</label><a href="mailto:hello@sahulat.pk?subject=Password%20recovery">Forgot password?</a></div>}
        <button className="auth-submit">{mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={18}/></button>
        <p>{mode === 'login' ? 'New to Sahulat?' : 'Already have an account?'} <Link to={mode === 'login' ? '/register':'/login'}>{mode === 'login'?'Create account':'Sign in'}</Link></p>
      </form>
    </div>
  )
}

function Services() {
  const [searchParams] = useSearchParams()
  const [services,setServices]=useState([])
  const [categoryOptions,setCategoryOptions]=useState(categories)
  const [search,setSearch]=useState(searchParams.get('search') || '')
  const [debouncedSearch,setDebouncedSearch]=useState(searchParams.get('search') || '')
  const [category,setCategory]=useState('')
  const [sort,setSort]=useState('name')
  const [minPrice,setMinPrice]=useState('')
  const [maxPrice,setMaxPrice]=useState('')
  const [page,setPage]=useState(1)
  const [pagination,setPagination]=useState(null)
  const [error,setError]=useState('')
  const [categoryError,setCategoryError]=useState('')
  const [loading,setLoading]=useState(true)
  useEffect(()=>{
    const timer=setTimeout(()=>setDebouncedSearch(search.trim()),250)
    return()=>clearTimeout(timer)
  },[search])
  useEffect(()=>{
    const controller=new AbortController()
    api.get('/categories',{signal:controller.signal})
      .then(({data})=>{
        const options=data.categories.map(item=>({...item,icon:categories.find(c=>c.name===item.name)?.icon||Sparkles}))
        setCategoryOptions(options.length?options:categories)
      })
      .catch(requestError=>{if(requestError.name!=='CanceledError')setCategoryError('Unable to load service categories.')})
    return()=>controller.abort()
  },[])
  useEffect(()=>{
    const controller=new AbortController()
    setLoading(true)
    setError('')
    api.get('/services',{params:{search:debouncedSearch,category,sort,minPrice:minPrice||undefined,maxPrice:maxPrice||undefined,page,limit:9},signal:controller.signal})
      .then(({data})=>{setServices(data.services);setPagination(data.pagination)})
      .catch(requestError=>{
        if(requestError.name==='CanceledError')return
        setServices([])
        setPagination(null)
        setError(requestError.response?.data?.message||'Unable to load services.')
      })
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    return()=>controller.abort()
  },[debouncedSearch,category,sort,minPrice,maxPrice,page])
  const changeFilter=(setter,value)=>{setter(value);setPage(1)}
  const clearFilters=()=>{
    setSearch('')
    setCategory('')
    setSort('name')
    setMinPrice('')
    setMaxPrice('')
    setPage(1)
  }
  return (
    <><Navbar/><main className="services-page">
      <section className="services-banner"><div><span>PROFESSIONAL SERVICES</span><h1>Book a Service</h1><p>Trusted professionals for every need.</p></div></section>
      <div className="services-toolbar">
        <div className="service-search"><Search size={18}/><input value={search} onChange={e=>changeFilter(setSearch,e.target.value)} placeholder="Search name, category, or keyword" aria-label="Search services"/></div>
        <div className="service-filters">
          <label>Min PKR<input aria-label="Minimum price" type="number" min="0" step="0.01" value={minPrice} onChange={e=>changeFilter(setMinPrice,e.target.value)}/></label>
          <label>Max PKR<input aria-label="Maximum price" type="number" min="0" step="0.01" value={maxPrice} onChange={e=>changeFilter(setMaxPrice,e.target.value)}/></label>
          <select aria-label="Sort services" value={sort} onChange={e=>changeFilter(setSort,e.target.value)}><option value="name">Name</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="rating">Top rated</option></select>
          <button type="button" className="clear-service-filters" onClick={clearFilters} disabled={!search&&!category&&!minPrice&&!maxPrice&&sort==='name'}>Clear filters</button>
        </div>
      </div>
      {categoryError&&<div className="alert" role="status">{categoryError}</div>}
      <div className="marketplace-layout">
        <aside className="category-sidebar"><h3>Categories</h3><button className={!category?'active':''} onClick={()=>changeFilter(setCategory,'')}><Sparkles size={17}/> All Services</button>{categoryOptions.map(c=><button className={category===c.name?'active':''} key={c.name} onClick={()=>changeFilter(setCategory,c.name)}><c.icon size={17}/> {c.name}</button>)}</aside>
        <section className="marketplace-grid" aria-live="polite">
          {loading?<div className="empty-market"><span className="service-loading" aria-hidden="true"></span><h3>Loading services...</h3></div>
            :error?<div className="empty-market"><Search/><h3>Services unavailable</h3><p>{error}</p></div>
              :services.length?services.map((s,index)=><motion.article className="market-service-card" key={s._id} initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:index*.05}}>
                <div className="market-service-image"><img src={getServiceImage(s)} alt={s.name} onError={fallbackServiceImage}/><span><Star size={12} fill="currentColor"/> {s.ratingCount?s.ratingAverage.toFixed(1):'New'}{s.ratingCount?` (${s.ratingCount})`:''}</span></div>
                <div className="market-service-body"><span>{s.category}</span><h3>{s.name}</h3><p>{s.description}</p><div className="service-card-meta"><span>Provider <strong>Matched after request</strong></span><span>Availability <strong>Request a time</strong></span></div><div className="service-card-actions"><strong>PKR {s.basePrice.toLocaleString()}</strong><Link className="service-details-button" to={`/services/${s._id}`}>View Details</Link><Link className="book-button" to={`/services/${s._id}`}>Book Now</Link></div></div>
              </motion.article>)
                :<div className="empty-market"><Search/><h3>No services found</h3><p>Try another search or category, or clear your filters.</p><button className="clear-service-filters" type="button" onClick={clearFilters}>Clear filters</button></div>}
          {!loading&&!error&&pagination?.totalPages>1&&<div className="service-pagination"><button disabled={page<=1} onClick={()=>setPage(value=>value-1)}>Previous</button><span>Page {pagination.page} of {pagination.totalPages}</span><button disabled={page>=pagination.totalPages} onClick={()=>setPage(value=>value+1)}>Next</button></div>}
        </section>
      </div>
    </main></>
  )
}

function ServiceDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [service, setService] = useState(null)
  const [form, setForm] = useState({ scheduledAt:'', city:'', area:'', addressLine:'', notes:'' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller=new AbortController()
    setLoading(true)
    setError('')
    setService(null)
    api.get(`/services/${id}`,{signal:controller.signal})
      .then(({ data }) => { setService(data.service); setError('') })
      .catch((requestError) => {if(requestError.name!=='CanceledError')setError(requestError.response?.data?.message||'Unable to load this service. Please return to the service list.')})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    return()=>controller.abort()
  }, [id])

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const submit = async (event) => {
    event.preventDefault()
    if (user?.role !== 'customer') return
    setSaving(true)
    setError('')
    try {
      const { data } = await api.post('/bookings', {
        service: service._id,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        address: { city: form.city, area: form.area, addressLine: form.addressLine },
        notes: form.notes,
      })
      navigate(`/customer/bookings/${data.booking._id}`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create the booking. Please check the details and try again.')
    } finally {
      setSaving(false)
    }
  }

  return <><Navbar/><main className="service-detail-page">
    <Link to="/services" className="service-back"><ArrowLeft size={16}/> All services</Link>
    {error && <div className="alert">{error}</div>}
    {loading&&<div className="mini-empty" role="status">Loading service details...</div>}
    {service && <div className="service-detail-layout">
      <article className="service-detail-card">
        <img src={getServiceImage(service)} alt={service.name} onError={fallbackServiceImage}/>
        <div><span>{service.category}</span><h1>{service.name}</h1><p>{service.description}</p><strong>PKR {service.basePrice.toLocaleString()}</strong>
          <div className="service-detail-meta"><span>Rating <strong>{service.ratingCount?`${service.ratingAverage.toFixed(1)} / 5 (${service.ratingCount})`:'New service'}</strong></span><span>Provider <strong>Matched after request</strong></span><span>Availability <strong>Request a preferred time</strong></span>{service.estimatedDuration&&<span>Estimated duration <strong>{service.estimatedDuration}</strong></span>}</div>
        </div>
      </article>
      <form className="service-booking-form" onSubmit={submit}>
        <span>BOOK A SERVICE</span><h2>Choose a time and location</h2>
        <label>Date and time<input type="datetime-local" required value={form.scheduledAt} min={localDateTimeMinimum()} onChange={e=>update('scheduledAt',e.target.value)}/></label>
        <label>City<input required value={form.city} onChange={e=>update('city',e.target.value)} placeholder="Karachi"/></label>
        <label>Area<input required value={form.area} onChange={e=>update('area',e.target.value)} placeholder="Gulshan"/></label>
        <label>Address<input required value={form.addressLine} onChange={e=>update('addressLine',e.target.value)} placeholder="Street and house details"/></label>
        <label>Notes (optional)<textarea value={form.notes} onChange={e=>update('notes',e.target.value)} maxLength={500} placeholder="Share helpful details with your provider"/></label>
        {user?.role === 'customer'
          ? <button className="auth-submit" disabled={saving}>{saving?'Creating booking...':'Confirm booking'} <ArrowRight size={17}/></button>
          : user ? <p className="service-booking-note">Only customer accounts can place bookings.</p>
            : <Link className="auth-submit service-login" to="/login">Sign in to book</Link>}
      </form>
    </div>}
  </main></>
}

function localDateTimeMinimum() {
  const date = new Date(Date.now() + 3600000)
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 16)
}

function DashboardShell({ title, role, children }) {
  const { user, logout }=useAuth()
  const [unreadCount,setUnreadCount]=useState(0)
  useEffect(()=>{
    const load=()=>api.get('/notifications').then(({data})=>setUnreadCount(data.unreadCount)).catch(()=>setUnreadCount(0))
    load()
    window.addEventListener('sahulat-notification',load)
    return()=>window.removeEventListener('sahulat-notification',load)
  },[])
  const isCustomer = role === 'customer'
  const isProvider = role === 'provider'
  const isAdmin = role === 'admin'
  const nav = isCustomer ? [
    ['Dashboard',`/${role}/dashboard`,LayoutDashboard],['My Bookings','/customer/bookings',CalendarDays],['Wallet','/customer/wallet',Wallet],
    ['Notifications','/customer/notifications',Bell],['Reviews','/customer/reviews',Star],['Profile','/customer/profile',UserRound],['Settings','/customer/settings',Settings],
  ] : isProvider ? [
    ['Dashboard','/provider/dashboard',LayoutDashboard],['My Jobs','/provider/jobs',BriefcaseBusiness],['Availability','/provider/availability',CalendarDays],
    ['Earnings','/provider/earnings',CircleDollarSign],['Reviews','/provider/reviews',Star],['Notifications','/provider/notifications',Bell],['Profile','/provider/profile',UserRound],['Settings','/provider/profile',Settings],
  ] : [
    ['Dashboard','/admin/dashboard',LayoutDashboard],['Users','/admin/users',Users],['Providers','/admin/providers',ShieldCheck],
    ['Bookings','/admin/bookings',CalendarDays],['Services','/admin/services',BriefcaseBusiness],['Reviews','/admin/reviews',Star],['Reports','/admin/reports',TrendingUp],['Notifications','/admin/notifications',Bell],['Settings','/admin/settings',Settings],
  ]
  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Logo compact />
        <nav>{nav.map(([label,path,Icon])=><Link key={label} to={path}><Icon size={19}/><span>{label}</span></Link>)}</nav>
        <button className="sidebar-logout" onClick={logout}><LogOut size={19}/><span>Logout</span></button>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><button className="dashboard-menu"><Menu size={20}/></button><div className="dashboard-search"><Search size={17}/><input placeholder="Search in Sahulat"/></div><div className="topbar-actions"><Link to={`/${role}/notifications`} aria-label={`${unreadCount} unread notifications`}><Bell size={19}/>{unreadCount>0&&<i></i>}</Link><div className="topbar-profile"><div>{user.name?.[0]?.toUpperCase()}</div><span><strong>{user.name}</strong><small>{role}</small></span><ChevronDown size={14}/></div></div></header>
        <div className="dashboard-content"><div className="dashboard-title"><div><span>{isAdmin?'ADMIN WORKSPACE':isProvider?'PROVIDER WORKSPACE':'CUSTOMER DASHBOARD'}</span><h1>{title}</h1></div></div>{children}</div>
      </section>
    </div>
  )
}

function CustomerDashboard() {
  const [bookings,setBookings]=useState([]); const [services,setServices]=useState([]); const [wallet,setWallet]=useState(null)
  useEffect(()=>{api.get('/bookings').then(({data})=>setBookings(data.bookings)).catch(()=>{});api.get('/services').then(({data})=>setServices(data.services)).catch(()=>{});api.get('/wallet').then(({data})=>setWallet(data.wallet)).catch(()=>{})},[])
  return <DashboardShell title="Welcome back!" role="customer">
    <section className="welcome-banner"><div><span>YOUR EVERYDAY ASSISTANT</span><h2>What can we help you with today?</h2><Link to="/services">Explore services <ArrowRight size={16}/></Link></div><div className="home-illustration"><Home size={84}/><span className="home-sun"></span></div></section>
    <div className="customer-stat-grid">
      <article><div className="stat-icon"><CalendarDays/></div><div><span>Total bookings</span><strong>{bookings.length}</strong><small>All time</small></div></article>
      <article><div className="stat-icon gold"><Clock3/></div><div><span>Active bookings</span><strong>{bookings.filter(b=>['Accepted','On the way','In Progress'].includes(b.status)).length}</strong><small>In progress</small></div></article>
      <article><div className="stat-icon"><CheckCircle2/></div><div><span>Completed</span><strong>{bookings.filter(b=>b.status==='Completed').length}</strong><small>Successful jobs</small></div></article>
    </div>
    <div className="customer-grid">
      <section className="dashboard-panel recent-panel"><div className="panel-title"><h2>Recent bookings</h2><Link to="/customer/bookings">View all</Link></div>
        {bookings.length ? bookings.slice(0,4).map(b=><Link className="recent-booking" key={b._id} to={`/customer/bookings/${b._id}`}><div className="booking-icon"><Wrench size={18}/></div><div><strong>{b.service?.name || 'Service booking'}</strong><span>{b.trackingNumber}</span></div><span className={`status-pill ${b.status.toLowerCase().replaceAll(' ','-')}`}>{b.status}</span><ChevronRight size={16}/></Link>) : <div className="mini-empty">No bookings yet</div>}
      </section>
      <aside className="wallet-preview"><div className="wallet-preview-head"><div><span>Sahulat Wallet</span><strong>PKR {(wallet?.balance || 0).toLocaleString()}</strong></div><Wallet/></div><Link to="/customer/wallet">View wallet <ArrowRight size={15}/></Link></aside>
    </div>
    <section className="quick-section"><div className="panel-title"><h2>Quick book</h2><Link to="/services">Browse all</Link></div><div className="quick-grid">{services.slice(0,3).map(s=><article key={s._id}><img src={s.image||serviceImages[s.category]||serviceImages['Other Everyday Services']} alt={s.name}/><div><span>{s.category}</span><h3>{s.name}</h3><strong>From PKR {s.basePrice.toLocaleString()}</strong><Link to={`/services/${s._id}`}>Book now</Link></div></article>)}</div></section>
  </DashboardShell>
}

function BookingDetail() {
  const {user}=useAuth()
  const {id}=useParams(); const [data,setData]=useState(null); const [review,setReview]=useState(null); const [reviewLoaded,setReviewLoaded]=useState(false)
  const [rating,setRating]=useState('5'); const [comment,setComment]=useState(''); const [reviewError,setReviewError]=useState(''); const [savingReview,setSavingReview]=useState(false)
  useEffect(()=>{api.get(`/bookings/${id}`).then(({data})=>setData(data)).catch(()=>setData(null));if(user?.role==='customer')api.get(`/reviews/booking/${id}`).then(({data})=>setReview(data.review)).catch(()=>setReviewError('Unable to check whether this booking has already been reviewed.')).finally(()=>setReviewLoaded(true))},[id,user?.role])
  if(!data) return <DashboardShell title="Booking details" role={user?.role||'customer'}><div className="mini-empty">Loading or booking not found.</div></DashboardShell>
  const cancel=async()=>{await api.patch(`/bookings/${id}/cancel`);window.location.reload()}
  const submitReview=async(event)=>{event.preventDefault();setSavingReview(true);setReviewError('');try{const {data:result}=await api.post('/reviews',{booking:data.booking._id,rating:Number(rating),comment});setReview(result.review)}catch(error){setReviewError(error.response?.data?.message||'Unable to submit your review.')}finally{setSavingReview(false)}}
  return <DashboardShell title="Booking details" role={user?.role||'customer'}><div className="detail-layout"><article className="detail-main"><span className="detail-label">TRACKING NUMBER</span><h2>{data.booking.trackingNumber}</h2><div className="detail-service"><div className="booking-icon"><Wrench/></div><div><strong>{data.booking.service?.name}</strong><span>PKR {data.booking.amount.toLocaleString()}</span></div></div>{user?.role==='customer'&&<button className="cancel-button" onClick={cancel} disabled={['Cancelled','Completed'].includes(data.booking.status)}>Cancel booking</button>}</article><article className="detail-timeline"><h3>Booking timeline</h3>{data.history.map((h,i)=><div className="timeline-row" key={h._id}><span className={i===data.history.length-1?'active':''}><CheckCircle2 size={15}/></span><div><strong>{h.status}</strong><small>{new Date(h.createdAt).toLocaleString()}</small></div></div>)}</article>
    {user?.role==='customer'&&data.booking.status==='Completed'&&data.booking.provider&&<section className="review-panel">{review?<><span>YOUR REVIEW</span><h3>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)} · {review.rating}/5</h3><p>{review.comment||'Thanks for your feedback.'}</p></>:!reviewLoaded?<div className="mini-empty">Checking review status...</div>:<form onSubmit={submitReview}><span>SHARE YOUR EXPERIENCE</span><h3>Review this service</h3>{reviewError&&<div className="alert">{reviewError}</div>}<label>Rating<select value={rating} onChange={e=>setRating(e.target.value)}>{[5,4,3,2,1].map(value=><option key={value} value={value}>{value} / 5</option>)}</select></label><label>Comment<textarea value={comment} maxLength={1000} onChange={e=>setComment(e.target.value)} placeholder="What went well?"/></label><button className="auth-submit" disabled={savingReview}>{savingReview?'Submitting...':'Submit review'} <ArrowRight size={17}/></button></form>}</section>}
  </div></DashboardShell>
}

function CustomerBookings() {
  const [bookings,setBookings]=useState([])
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(true)
  const load=()=>api.get('/bookings').then(({data})=>{setBookings(data.bookings);setError('')}).catch(()=>setError('Unable to load your bookings. Please try again.')).finally(()=>setLoading(false))
  useEffect(()=>{load();window.addEventListener('sahulat-notification',load);return()=>window.removeEventListener('sahulat-notification',load)},[])
  const cancel=async(id)=>{if(!window.confirm('Cancel this booking?'))return;try{await api.patch(`/bookings/${id}/cancel`);await load()}catch(e){setError(e.response?.data?.message||'Unable to cancel this booking.')}}
  return <DashboardShell title="My bookings" role="customer">
    {error&&<div className="alert">{error}</div>}
    {loading?<div className="mini-empty">Loading bookings...</div>:<div className="booking-list-page">{bookings.map((booking)=><article className="booking-list-row" key={booking._id}>
      <div className="booking-icon"><Wrench size={18}/></div><div><span>{booking.service?.category}</span><strong>{booking.service?.name||'Service booking'}</strong><small>{booking.trackingNumber} · {new Date(booking.scheduledAt).toLocaleString()}</small></div>
      <span className={`status-pill ${booking.status.toLowerCase().replaceAll(' ','-')}`}>{booking.status}</span><Link to={`/customer/bookings/${booking._id}`}>Details <ChevronRight size={14}/></Link>
      {['Requested','Accepted'].includes(booking.status)&&<button className="cancel-button" onClick={()=>cancel(booking._id)}>Cancel</button>}
    </article>)}{!bookings.length&&!error&&<div className="mini-empty">You have no bookings yet. <Link to="/services">Explore services</Link></div>}</div>}
  </DashboardShell>
}

function ProfilePage() {
  const { user, updateProfile }=useAuth()
  const [form,setForm]=useState({name:user.name||'',phone:user.phone||'',language:user.language||'en',city:user.address?.city||'',area:user.address?.area||'',addressLine:user.address?.addressLine||''})
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  const [saving,setSaving]=useState(false)
  const update=(key,value)=>setForm(current=>({...current,[key]:value}))
  const submit=async(event)=>{event.preventDefault();setSaving(true);setError('');setMessage('');try{await updateProfile({name:form.name,phone:form.phone,language:form.language,address:{city:form.city,area:form.area,addressLine:form.addressLine}});setMessage('Profile saved.')}catch(e){setError(e.response?.data?.message||'Unable to save profile.')}finally{setSaving(false)}}
  return <DashboardShell title="Profile settings" role="customer"><form className="profile-form" onSubmit={submit}>
    {error&&<div className="alert">{error}</div>}{message&&<div className="profile-success">{message}</div>}
    <label>Full name<input required value={form.name} onChange={e=>update('name',e.target.value)}/></label>
    <label>Email address<input disabled value={user.email}/></label>
    <label>Phone number<input required value={form.phone} onChange={e=>update('phone',e.target.value)}/></label>
    <label>Language<select value={form.language} onChange={e=>update('language',e.target.value)}><option value="en">English</option><option value="ur">Urdu</option></select></label>
    <label>City<input value={form.city} onChange={e=>update('city',e.target.value)}/></label>
    <label>Area<input value={form.area} onChange={e=>update('area',e.target.value)}/></label>
    <label className="profile-address">Address<input value={form.addressLine} onChange={e=>update('addressLine',e.target.value)}/></label>
    <button className="auth-submit" disabled={saving}>{saving?'Saving...':'Save changes'} <ArrowRight size={17}/></button>
  </form></DashboardShell>
}

function WalletPage() {
  const [wallet,setWallet]=useState(null)
  const [transactions,setTransactions]=useState([])
  const [bookings,setBookings]=useState([])
  const [amount,setAmount]=useState('')
  const [error,setError]=useState('')
  const [busyBooking,setBusyBooking]=useState('')
  const load=()=>Promise.all([api.get('/wallet'),api.get('/bookings')]).then(([walletResponse,bookingResponse])=>{setWallet(walletResponse.data.wallet);setTransactions(walletResponse.data.transactions);setBookings(bookingResponse.data.bookings);setError('')}).catch(()=>setError('Unable to load wallet information. Please try again.'))
  useEffect(load,[])
  const add=async()=>{try{await api.post('/wallet/add-funds',{amount:Number(amount)});setAmount('');await load()}catch(e){setError(e.response?.data?.message||'Unable to add simulated funds.')}}
  const pay=async(booking)=>{setBusyBooking(booking._id);setError('');try{const {data}=await api.post(`/wallet/pay/${booking._id}`,{}, {headers:{'Idempotency-Key':crypto.randomUUID()}});window.location.assign(`/customer/payment-success/${data.transactionId}`)}catch(e){window.location.assign(`/customer/payment-failed?message=${encodeURIComponent(e.response?.data?.message||'Payment could not be completed.')}`)}finally{setBusyBooking('')}}
  const payable=bookings.filter(booking=>booking.status==='Completed'&&booking.paymentStatus==='pending')
  return <DashboardShell title="My wallet" role="customer">
    {error&&<div className="alert">{error}</div>}
    <div className="wallet-layout"><section className="wallet-hero"><span>AVAILABLE BALANCE</span><h2>PKR {(wallet?.balance||0).toLocaleString()}</h2><p>Simulated wallet funds</p><div><input type="number" min="1" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Enter amount"/><button onClick={add}><Plus size={16}/> Add funds</button></div></section>
      <section className="wallet-transactions"><div className="panel-title"><h2>Recent transactions</h2></div>{transactions.map(t=><div className="transaction-row" key={t._id}><div className={t.type==='credit'?'credit':'debit'}>{t.type==='credit'?'+':'-'}</div><div><strong>{t.description}</strong><span>{new Date(t.createdAt).toLocaleString()}</span></div><b>{t.type==='credit'?'+':'-'} PKR {t.amount.toLocaleString()}</b>{t.payment&&<Link to={`/customer/transactions/${t._id}`}>Receipt</Link>}</div>)}{!transactions.length&&<div className="mini-empty">No wallet transactions yet.</div>}</section>
    </div>
    {payable.length>0&&<section className="payable-bookings"><div className="panel-title"><h2>Completed services awaiting payment</h2></div>{payable.map(booking=><div key={booking._id}><span>{booking.service?.name} · {booking.trackingNumber}</span><strong>PKR {booking.amount.toLocaleString()}</strong><button onClick={()=>pay(booking)} disabled={busyBooking===booking._id}>{busyBooking===booking._id?'Processing...':'Pay securely'}</button></div>)}</section>}
  </DashboardShell>
}

function WalletReceipt({ success = false }) {
  const { transactionId }=useParams()
  const [params]=useSearchParams()
  const [transaction,setTransaction]=useState(null)
  const [error,setError]=useState(success?'':'')
  useEffect(()=>{if(transactionId)api.get(`/wallet/transactions/${transactionId}`).then(({data})=>setTransaction(data.transaction)).catch(()=>setError('Receipt not found or unavailable.'))},[transactionId])
  return <DashboardShell title={success?'Payment successful':'Transaction receipt'} role="customer">
    {success&&<div className="profile-success">Your simulated payment has been processed.</div>}
    {!success&&params.get('message')&&<div className="alert">{params.get('message')}</div>}
    {error&&<div className="alert">{error}</div>}
    {transaction&&<article className="receipt-card"><span>SAHULAT SIMULATED PAYMENT</span><h2>{transaction.payment?.receiptNumber||'Wallet transaction'}</h2><p>{transaction.description}</p><strong>PKR {transaction.amount.toLocaleString()}</strong><small>{new Date(transaction.createdAt).toLocaleString()}</small><p>Payment status: {transaction.payment?.status||'recorded'}</p><Link to="/customer/wallet">Return to wallet <ArrowRight size={16}/></Link></article>}
    {!success&&!params.get('message')&&<Link className="cta-primary" to="/customer/wallet">Return to wallet</Link>}
  </DashboardShell>
}

function NotificationsPage({ role = 'customer' }) {
  const [items,setItems]=useState([])
  const [unreadCount,setUnreadCount]=useState(0)
  const [error,setError]=useState('')
  const load=()=>api.get('/notifications').then(({data})=>{setItems(data.notifications);setUnreadCount(data.unreadCount);setError('')}).catch(()=>setError('Unable to load notifications. Please try again.'))
  useEffect(()=>{load();window.addEventListener('sahulat-notification',load);return()=>window.removeEventListener('sahulat-notification',load)},[])
  const read=async id=>{try{await api.patch(`/notifications/${id}/read`);setItems(v=>v.map(n=>n._id===id?{...n,read:true}:n));setUnreadCount(v=>Math.max(0,v-(items.find(n=>n._id===id&&!n.read)?1:0)))}catch{setError('Unable to mark this notification as read.')}}
  const readAll=async()=>{try{await api.patch('/notifications/read-all');setItems(v=>v.map(n=>({...n,read:true})));setUnreadCount(0)}catch{setError('Unable to mark notifications as read.')}}
  return <DashboardShell title="Notifications" role={role}><div className="notification-toolbar"><span>{unreadCount} unread</span><button onClick={readAll} disabled={!unreadCount}>Mark all as read</button></div>{error&&<div className="alert">{error}</div>}<div className="notification-list">{items.map(n=><button className={n.read?'':'unread'} key={n._id} onClick={()=>read(n._id)}><div className="notification-icon"><Bell size={18}/></div><div><strong>{n.title}</strong><p>{n.message}</p></div><time>{new Date(n.createdAt).toLocaleString()}</time></button>)}{!items.length&&!error&&<div className="mini-empty">No notifications yet.</div>}</div></DashboardShell>
}

function ProviderDashboard() {
  const [profile,setProfile]=useState(null); const [profileLoaded,setProfileLoaded]=useState(false); const [jobs,setJobs]=useState([]); const [reviews,setReviews]=useState([]); const [error,setError]=useState('')
  const loadProfile=()=>api.get('/providers/me').then(({data})=>{setProfile(data.profile);setProfileLoaded(true)}).catch(()=>{setError('Unable to load your provider profile.');setProfileLoaded(true)})
  const loadJobs=()=>api.get('/bookings').then(({data})=>setJobs(data.bookings)).catch(()=>setError('Unable to load provider jobs.'))
  useEffect(()=>{loadProfile();loadJobs();api.get('/reviews/mine').then(({data})=>setReviews(data.reviews)).catch(()=>setError('Unable to load customer reviews.'));window.addEventListener('sahulat-notification',loadJobs);return()=>window.removeEventListener('sahulat-notification',loadJobs)},[])
  const apply=async(e)=>{e.preventDefault();const fd=new FormData(e.target);try{await api.post('/providers/apply',fd);await loadProfile()}catch(error){setError(error.response?.data?.message || 'Unable to submit application')}}
  const update=async(id,status)=>{try{await api.patch(`/bookings/${id}/status`,{status});await loadJobs()}catch(e){setError(e.response?.data?.message||'Unable to update job status.')}}
  const nextStatuses={Requested:['Accepted','Cancelled'],Accepted:['On the way','Cancelled'],'On the way':['In Progress'],'In Progress':['Completed'],Completed:[],Cancelled:[]}
  return <DashboardShell title="Provider overview" role="provider">
    {error&&<div className="alert">{error}</div>}
    {!profileLoaded?<div className="mini-empty">Loading provider profile...</div>:!profile ? <form className="provider-form" onSubmit={apply}><div><span>PROVIDER APPLICATION</span><h2>Join the Sahulat network</h2></div><label>Business name<input name="businessName" required placeholder="Business or professional name"/></label><label>Service area<input name="serviceArea" required placeholder="City or area"/></label><label>Categories<input name="categories" placeholder="Home Services, Education & Tutoring"/></label><label>About your work<textarea name="bio" placeholder="Describe your experience"/></label><label>Verification documents<input type="file" name="documents" multiple accept=".pdf,.jpg,.jpeg,.png" required/></label><button className="auth-submit">Submit application <ArrowRight size={18}/></button></form> : <>
      <div className="provider-profile-banner"><div className="provider-avatar">{profile.businessName?.[0]}</div><div><span>{profile.verificationStatus==='approved'?'VERIFIED PROVIDER':'APPLICATION STATUS'}</span><h2>{profile.businessName}</h2><p>{profile.serviceArea}</p></div><div className={`verification-badge ${profile.verificationStatus}`}><ShieldCheck size={16}/>{profile.verificationStatus}</div></div>
      <div className="provider-stat-grid"><article><BriefcaseBusiness/><span>Total jobs</span><strong>{jobs.length}</strong></article><article><Clock3/><span>Active jobs</span><strong>{jobs.filter(b=>['Accepted','On the way','In Progress'].includes(b.status)).length}</strong></article><article><CheckCircle2/><span>Completed</span><strong>{jobs.filter(b=>b.status==='Completed').length}</strong></article><article><CircleDollarSign/><span>Est. earnings</span><strong>PKR {jobs.filter(b=>b.status==='Completed').reduce((sum,b)=>sum+ (b.amount||0),0).toLocaleString()}</strong></article></div>
      <div className="provider-grid"><section className="dashboard-panel"><div className="panel-title"><h2>Recent jobs and requests</h2><Link to="/provider/jobs">View all</Link></div>{jobs.map(b=>{const actions=b.provider?nextStatuses[b.status]:(b.status==='Requested'?['Accepted']:nextStatuses[b.status]);return <div className="provider-job" key={b._id}><div className="booking-icon"><Wrench/></div><div><strong>{b.trackingNumber}</strong><span>{b.service?.name} · {b.address?.area||''}</span></div><select value={b.status} onChange={e=>update(b._id,e.target.value)} disabled={profile.verificationStatus!=='approved'||!actions?.length}><option value={b.status}>{b.status}</option>{(actions||[]).map(status=><option key={status}>{status}</option>)}</select></div>})}{!jobs.length&&<div className="mini-empty">No matching jobs or requests yet.</div>}</section><aside className="availability-card"><div className="panel-title"><h2>Availability</h2><CalendarDays/></div><p><span className={profile.available?'':'offline'}></span>{profile.available?'Available to receive requests':'Not accepting requests'}</p><Link className="availability-link" to="/provider/availability">Manage schedule <ArrowRight size={14}/></Link></aside></div>
      <section className="dashboard-panel provider-reviews"><div className="panel-title"><h2>Recent customer reviews</h2><Link to="/provider/reviews">View all</Link></div>{reviews.slice(0,3).map(review=><article key={review._id}><div><strong>{review.customer?.name||'Customer'}</strong><span>{review.service?.name}</span></div><b><Star size={14} fill="currentColor"/> {review.rating}/5</b><p>{review.comment||'No written comment.'}</p></article>)}{!reviews.length&&<div className="mini-empty">Reviews from completed jobs will appear here.</div>}</section>
    </>}
  </DashboardShell>
}

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
}

function ProviderAvailabilityPage() {
  const [profile,setProfile]=useState(null)
  const [days,setDays]=useState([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [savingDate,setSavingDate]=useState('')
  const [message,setMessage]=useState('')
  const [available,setAvailable]=useState(true)
  useEffect(()=>{
    const start=new Date()
    start.setHours(0,0,0,0)
    const dates=Array.from({length:7},(_,index)=>{const date=new Date(start);date.setDate(start.getDate()+index);return {date:localDateKey(date),slots:[]}})
    Promise.all([api.get('/providers/me'),api.get('/providers/availability',{params:{from:dates[0].date,to:dates[6].date}})])
      .then(([profileResponse,scheduleResponse])=>{
        setProfile(profileResponse.data.profile)
        setAvailable(scheduleResponse.data.available)
        const schedules=new Map(scheduleResponse.data.availability.map(item=>[new Date(item.date).toISOString().slice(0,10),item.slots]))
        setDays(dates.map(day=>({...day,slots:schedules.get(day.date)?.map(slot=>({start:slot.start,end:slot.end}))||[]})))
      })
      .catch(e=>setError(e.response?.data?.message||'Availability could not be loaded. Approved provider access is required.'))
      .finally(()=>setLoading(false))
  },[])
  const editSlot=(date,index,key,value)=>setDays(current=>current.map(day=>day.date===date?{...day,slots:day.slots.map((slot,i)=>i===index?{...slot,[key]:value}:slot)}:day))
  const addSlot=date=>setDays(current=>current.map(day=>day.date===date?{...day,slots:[...day.slots,{start:'09:00',end:'17:00'}]}:day))
  const removeSlot=(date,index)=>setDays(current=>current.map(day=>day.date===date?{...day,slots:day.slots.filter((_,i)=>i!==index)}:day))
  const saveDay=async(day)=>{setSavingDate(day.date);setError('');setMessage('');try{await api.put('/providers/availability',{date:day.date,slots:day.slots});setMessage(`Schedule saved for ${day.date}.`)}catch(e){setError(e.response?.data?.message||'Unable to save schedule.')}finally{setSavingDate('')}}
  const toggleAvailable=async()=>{try{const {data}=await api.patch('/providers/availability/status',{available:!available});setAvailable(data.available);setMessage(data.available?'You are accepting service requests.':'You are not accepting service requests.')}catch(e){setError(e.response?.data?.message||'Unable to update availability status.')}}
  return <DashboardShell title="Availability schedule" role="provider">{error&&<div className="alert">{error}</div>}{message&&<div className="profile-success">{message}</div>}{loading?<div className="mini-empty">Loading schedule...</div>:!profile||profile.verificationStatus!=='approved'?<div className="mini-empty">An approved provider profile is required to manage a schedule.</div>:<>
    <section className="availability-control"><div><span>REQUEST STATUS</span><strong>{available?'Accepting new requests':'Paused'}</strong><small>Pause to temporarily stop receiving new booking requests.</small></div><button onClick={toggleAvailable}>{available?'Pause requests':'Accept requests'}</button></section>
    <div className="availability-week">{days.map(day=><article className="availability-day" key={day.date}><header><div><strong>{new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined,{weekday:'long'})}</strong><span>{new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</span></div><button onClick={()=>addSlot(day.date)}><Plus size={15}/> Add slot</button></header>{day.slots.map((slot,index)=><div className="availability-slot" key={`${day.date}-${index}`}><input aria-label="Slot starts" type="time" value={slot.start} onChange={e=>editSlot(day.date,index,'start',e.target.value)}/><span>to</span><input aria-label="Slot ends" type="time" value={slot.end} onChange={e=>editSlot(day.date,index,'end',e.target.value)}/><button aria-label="Remove slot" onClick={()=>removeSlot(day.date,index)}>×</button></div>)}{!day.slots.length&&<p>No hours set for this day.</p>}<button className="availability-save" onClick={()=>saveDay(day)} disabled={savingDate===day.date}>{savingDate===day.date?'Saving...':'Save day'}</button></article>)}</div>
  </>}</DashboardShell>
}

function ProviderEarningsPage() {
  const [bookings,setBookings]=useState([])
  const [error,setError]=useState('')
  useEffect(()=>{api.get('/bookings').then(({data})=>setBookings(data.bookings.filter(booking=>booking.status==='Completed'))).catch(()=>setError('Unable to load completed jobs.'))},[])
  const total=bookings.reduce((sum,booking)=>sum+(booking.amount||0),0)
  return <DashboardShell title="Earnings" role="provider">{error&&<div className="alert">{error}</div>}<section className="earnings-summary"><span>COMPLETED JOB VALUE</span><strong>PKR {total.toLocaleString()}</strong><p>Estimated gross value of completed bookings. Payout processing is not configured.</p></section><section className="dashboard-panel"><div className="panel-title"><h2>Completed jobs</h2></div>{bookings.map(booking=><article className="earning-row" key={booking._id}><div><strong>{booking.service?.name}</strong><span>{booking.trackingNumber} · {new Date(booking.scheduledAt).toLocaleDateString()}</span></div><b>PKR {(booking.amount||0).toLocaleString()}</b></article>)}{!bookings.length&&!error&&<div className="mini-empty">Completed jobs will appear here.</div>}</section></DashboardShell>
}

function ProviderReviewsPage() {
  const [reviews,setReviews]=useState([])
  const [error,setError]=useState('')
  useEffect(()=>{api.get('/reviews/mine').then(({data})=>setReviews(data.reviews)).catch(()=>setError('Unable to load customer reviews.'))},[])
  return <DashboardShell title="Customer reviews" role="provider">{error&&<div className="alert">{error}</div>}<div className="review-list">{reviews.map(review=><article key={review._id}><div><strong>{review.customer?.name||'Customer'}</strong><span>{review.service?.name}</span></div><b><Star size={15} fill="currentColor"/> {review.rating}/5</b><p>{review.comment||'No written comment.'}</p><small>{new Date(review.createdAt).toLocaleDateString()}</small></article>)}{!reviews.length&&!error&&<div className="mini-empty">No reviews yet.</div>}</div></DashboardShell>
}

function CustomerReviewsPage() {
  const [reviews,setReviews]=useState([])
  const [error,setError]=useState('')
  useEffect(()=>{api.get('/reviews/mine').then(({data})=>setReviews(data.reviews)).catch(()=>setError('Unable to load your reviews.'))},[])
  return <DashboardShell title="My reviews" role="customer">{error&&<div className="alert">{error}</div>}<div className="review-list">{reviews.map(review=><article key={review._id}><div><strong>{review.service?.name||'Service'}</strong><span>{new Date(review.createdAt).toLocaleDateString()}</span></div><b><Star size={15} fill="currentColor"/> {review.rating}/5</b><p>{review.comment||'No written comment.'}</p></article>)}{!reviews.length&&!error&&<div className="mini-empty">Reviews you leave after a completed booking will appear here.</div>}</div></DashboardShell>
}

function AdminReviewsPage() {
  const [reviews,setReviews]=useState([])
  const [status,setStatus]=useState('')
  const [error,setError]=useState('')
  const load=()=>api.get('/reviews/admin',{params:{status,page:1,limit:50}}).then(({data})=>{setReviews(data.reviews);setError('')}).catch(()=>setError('Unable to load review moderation queue.'))
  useEffect(()=>{load()},[status])
  const moderate=async(review,nextStatus)=>{try{await api.patch(`/reviews/admin/${review._id}`,{status:nextStatus});await load()}catch(e){setError(e.response?.data?.message||'Unable to update review status.')}}
  return <DashboardShell title="Review moderation" role="admin"><div className="admin-filter-row"><span>Moderate customer feedback and provider ratings</span><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All reviews</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></div>{error&&<div className="alert">{error}</div>}<div className="review-list">{reviews.map(review=><article key={review._id}><div><strong>{review.service?.name} · {review.provider?.businessName}</strong><span>{review.customer?.name} · {new Date(review.createdAt).toLocaleDateString()}</span></div><b><Star size={15} fill="currentColor"/> {review.rating}/5</b><p>{review.comment||'No written comment.'}</p><div className="review-actions"><span className={`provider-status ${review.status}`}>{review.status}</span><button disabled={review.status==='approved'} onClick={()=>moderate(review,'approved')}>Approve</button><button disabled={review.status==='rejected'} onClick={()=>moderate(review,'rejected')}>Reject</button></div></article>)}{!reviews.length&&!error&&<div className="mini-empty">No reviews match this filter.</div>}</div></DashboardShell>
}

function AdminDashboard() {
  const [data,setData]=useState(null); const [providers,setProviders]=useState([]); const [search,setSearch]=useState(''); const [range,setRange]=useState('30'); const [error,setError]=useState('')
  useEffect(()=>{
    const to=new Date()
    const params={}
    if(range!=='all'){const from=new Date(to);from.setDate(from.getDate()-Number(range));params.from=from.toISOString();params.to=to.toISOString()}
    Promise.all([api.get('/admin/analytics',{params}),api.get('/admin/providers')])
      .then(([analyticsResponse,providerResponse])=>{setData(analyticsResponse.data);setProviders(providerResponse.data.providers);setError('')})
      .catch(()=>setError('Unable to load admin analytics and providers.'))
  },[range])
  const verify=async(id,status)=>{try{await api.patch(`/admin/providers/${id}/verification`,{status});setProviders(v=>v.map(p=>p._id===id?{...p,verificationStatus:status}:p))}catch(e){setError(e.response?.data?.message||'Unable to update provider verification.')}}
  const colors=['#064E3B','#087F68','#10B981','#D6AA55','#9DB7A8']
  if(!data) return <DashboardShell title="Admin overview" role="admin">{error?<div className="alert">{error}</div>:<div className="mini-empty">Loading analytics...</div>}</DashboardShell>
  const visibleProviders=providers.filter(p=>(p.businessName||'').toLowerCase().includes(search.toLowerCase()))
  return <DashboardShell title="Admin overview" role="admin">
    {error&&<div className="alert">{error}</div>}
    <div className="admin-stat-grid">
      <article><div><Users/></div><span>Total users</span><strong>{data.totals.totalUsers}</strong></article>
      <article><div><CalendarDays/></div><span>Total bookings</span><strong>{data.totals.totalBookings}</strong></article>
      <article><div><CircleDollarSign/></div><span>Revenue</span><strong>PKR {data.totals.simulatedRevenue.toLocaleString()}</strong></article>
      <article><div><ShieldCheck/></div><span>Providers</span><strong>{data.totals.verifiedProviders}</strong></article>
    </div>
    <div className="admin-chart-grid"><section className="dashboard-panel chart-panel"><div className="panel-title"><h2>Booking analytics</h2><select aria-label="Analytics date range" value={range} onChange={e=>setRange(e.target.value)}><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="all">All time</option></select></div><ResponsiveContainer width="100%" height={250}><BarChart data={data.byStatus.map(v=>({name:v._id,count:v.count}))}><XAxis dataKey="name" hide/><Tooltip/><Bar dataKey="count" fill="#087F68" radius={[7,7,0,0]}/></BarChart></ResponsiveContainer></section><section className="dashboard-panel chart-panel"><div className="panel-title"><h2>Category distribution</h2></div><ResponsiveContainer width="100%" height={250}><PieChart><Pie data={data.byCategory.map(v=>({name:v._id,value:v.count}))} dataKey="value" innerRadius={58} outerRadius={88}>{data.byCategory.map((_v,i)=><Cell key={i} fill={colors[i%colors.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></section></div>
    <div className="admin-chart-grid"><section className="dashboard-panel verification-panel"><div className="panel-title"><h2>Recent activity</h2><Link to="/admin/bookings">All bookings</Link></div>{data.recentBookings.map(booking=><div className="verification-row" key={booking._id}><div className="booking-icon"><CalendarDays size={18}/></div><div><strong>{booking.trackingNumber} · {booking.service?.name}</strong><span>{booking.customer?.name} · {booking.status}</span></div><small>{new Date(booking.createdAt).toLocaleDateString()}</small></div>)}{!data.recentBookings.length&&<div className="mini-empty">No recent booking activity.</div>}</section><section className="dashboard-panel verification-panel"><div className="panel-title"><h2>Top service areas</h2></div>{data.byArea.map(area=><div className="area-row" key={area._id}><span>{area._id||'Unspecified'}</span><strong>{area.count}</strong></div>)}{!data.byArea.length&&<div className="mini-empty">No area data yet.</div>}</section></div>
    <section className="dashboard-panel verification-panel"><div className="panel-title"><h2>Provider verification</h2><div className="table-search"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search provider"/></div></div>{visibleProviders.map(p=><div className="verification-row" key={p._id}><div className="provider-avatar small">{p.businessName?.[0]}</div><div><strong>{p.businessName}</strong><span>{p.user?.email}</span></div><span className={`provider-status ${p.verificationStatus}`}>{p.verificationStatus}</span>{p.verificationStatus==='pending'&&<div className="verification-actions"><button onClick={()=>verify(p._id,'approved')}><CheckCircle2 size={15}/> Approve</button><button onClick={()=>verify(p._id,'rejected')}>Reject</button></div>}</div>)}</section>
  </DashboardShell>
}

function AdminUsersPage() {
  const [users,setUsers]=useState([])
  const [search,setSearch]=useState('')
  const [role,setRole]=useState('')
  const [error,setError]=useState('')
  const [page,setPage]=useState(1)
  const [pagination,setPagination]=useState(null)
  const load=()=>api.get('/admin/users',{params:{search,role,page,limit:20}}).then(({data})=>{setUsers(data.users);setPagination(data.pagination);setError('')}).catch(()=>setError('Unable to load users.'))
  useEffect(()=>{load()},[search,role,page])
  const toggle=async(user)=>{try{const {data}=await api.patch(`/admin/users/${user._id}`,{active:!user.active});setUsers(current=>current.map(item=>item._id===user._id?data.user:item))}catch(e){setError(e.response?.data?.message||'Unable to update account status.')}}
  return <DashboardShell title="Manage users" role="admin"><div className="admin-filter-row"><div className="table-search"><Search size={15}/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder="Search name or email"/></div><select value={role} onChange={e=>{setRole(e.target.value);setPage(1)}}><option value="">All roles</option><option value="customer">Customers</option><option value="provider">Providers</option><option value="admin">Admins</option></select></div>{error&&<div className="alert">{error}</div>}<div className="admin-record-list">{users.map(user=><article key={user._id}><div className="provider-avatar small">{user.name?.[0]}</div><div><strong>{user.name}</strong><span>{user.email} · {user.role}</span></div><span className={user.active?'provider-status approved':'provider-status rejected'}>{user.active?'Active':'Suspended'}</span><button onClick={()=>toggle(user)}>{user.active?'Suspend':'Reactivate'}</button></article>)}{!users.length&&!error&&<div className="mini-empty">No matching users.</div>}</div>{pagination?.totalPages>1&&<div className="service-pagination"><button disabled={page<=1} onClick={()=>setPage(value=>value-1)}>Previous</button><span>Page {pagination.page} of {pagination.totalPages}</span><button disabled={page>=pagination.totalPages} onClick={()=>setPage(value=>value+1)}>Next</button></div>}</DashboardShell>
}

function AdminBookingsPage() {
  const [bookings,setBookings]=useState([])
  const [status,setStatus]=useState('')
  const [search,setSearch]=useState('')
  const [from,setFrom]=useState('')
  const [to,setTo]=useState('')
  const [page,setPage]=useState(1)
  const [pagination,setPagination]=useState(null)
  const [error,setError]=useState('')
  const load=()=>api.get('/admin/bookings',{params:{status,search,from:from||undefined,to:to||undefined,page,limit:20}}).then(({data})=>{setBookings(data.bookings);setPagination(data.pagination);setError('')}).catch(()=>setError('Unable to load bookings.'))
  useEffect(()=>{load()},[status,search,from,to,page])
  const update=async(booking,nextStatus)=>{try{await api.patch(`/bookings/${booking._id}/status`,{status:nextStatus});await load()}catch(e){setError(e.response?.data?.message||'Unable to update booking status.')}}
  return <DashboardShell title="All bookings" role="admin"><div className="admin-filter-row"><div className="table-search"><Search size={15}/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder="Tracking number"/></div><select value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="">All statuses</option>{['Requested','Accepted','On the way','In Progress','Completed','Cancelled'].map(value=><option key={value}>{value}</option>)}</select><label>From<input type="date" value={from} onChange={e=>{setFrom(e.target.value);setPage(1)}}/></label><label>To<input type="date" value={to} onChange={e=>{setTo(e.target.value);setPage(1)}}/></label></div>{error&&<div className="alert">{error}</div>}<div className="admin-record-list">{bookings.map(booking=><article key={booking._id}><div className="booking-icon"><CalendarDays size={18}/></div><div><strong>{booking.trackingNumber} · {booking.service?.name}</strong><span>{booking.customer?.name} · {booking.address?.area}, {booking.address?.city}</span></div><select value={booking.status} onChange={e=>update(booking,e.target.value)}>{['Requested','Accepted','On the way','In Progress','Completed','Cancelled'].map(value=><option key={value}>{value}</option>)}</select><Link to={`/admin/bookings/${booking._id}`}>Details</Link></article>)}{!bookings.length&&!error&&<div className="mini-empty">No matching bookings.</div>}</div>{pagination?.totalPages>1&&<div className="service-pagination"><button disabled={page<=1} onClick={()=>setPage(value=>value-1)}>Previous</button><span>Page {pagination.page} of {pagination.totalPages}</span><button disabled={page>=pagination.totalPages} onClick={()=>setPage(value=>value+1)}>Next</button></div>}</DashboardShell>
}

function AdminServicesPage() {
  const [services,setServices]=useState([])
  const [categories,setCategories]=useState([])
  const [serviceForm,setServiceForm]=useState({name:'',category:'',description:'',basePrice:''})
  const [categoryName,setCategoryName]=useState('')
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const load=()=>Promise.all([api.get('/admin/services'),api.get('/categories')]).then(([serviceResponse,categoryResponse])=>{setServices(serviceResponse.data.services);setCategories(categoryResponse.data.categories);setError('')}).catch(()=>setError('Unable to load services and categories.'))
  useEffect(()=>{load()},[])
  const createCategory=async(event)=>{event.preventDefault();setError('');setMessage('');const name=categoryName.trim();const slug=name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');try{await api.post('/categories',{name,slug});setCategoryName('');setMessage('Category created.');await load()}catch(e){setError(e.response?.data?.message||'Unable to create category.')}}
  const createService=async(event)=>{event.preventDefault();setError('');setMessage('');const slug=serviceForm.name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');try{await api.post('/admin/services',{...serviceForm,slug,basePrice:Number(serviceForm.basePrice)});setServiceForm({name:'',category:'',description:'',basePrice:''});setMessage('Service created.');await load()}catch(e){setError(e.response?.data?.message||'Unable to create service.')}}
  const toggleService=async(service)=>{try{if(service.active){await api.delete(`/admin/services/${service._id}`)}else{await api.patch(`/admin/services/${service._id}`,{active:true})}await load()}catch(e){setError(e.response?.data?.message||'Unable to update service.')}}
  const updatePrice=async(service,value)=>{const basePrice=Number(value);if(!Number.isFinite(basePrice)||basePrice<0)return;try{await api.patch(`/admin/services/${service._id}`,{basePrice});await load()}catch(e){setError(e.response?.data?.message||'Unable to update service price.')}}
  return <DashboardShell title="Services and categories" role="admin">
    {error&&<div className="alert">{error}</div>}{message&&<div className="profile-success">{message}</div>}
    <div className="admin-management-grid"><form className="admin-form" onSubmit={createCategory}><h2>Add category</h2><label>Category name<input required value={categoryName} onChange={e=>setCategoryName(e.target.value)} placeholder="Home Services"/></label><button className="auth-submit">Create category <Plus size={16}/></button></form>
      <form className="admin-form" onSubmit={createService}><h2>Add service</h2><label>Service name<input required value={serviceForm.name} onChange={e=>setServiceForm({...serviceForm,name:e.target.value})}/></label><label>Category<select required value={serviceForm.category} onChange={e=>setServiceForm({...serviceForm,category:e.target.value})}><option value="">Choose category</option>{categories.map(category=><option key={category._id}>{category.name}</option>)}</select></label><label>Description<textarea required value={serviceForm.description} onChange={e=>setServiceForm({...serviceForm,description:e.target.value})}/></label><label>Base price (PKR)<input type="number" min="0" step="0.01" required value={serviceForm.basePrice} onChange={e=>setServiceForm({...serviceForm,basePrice:e.target.value})}/></label><button className="auth-submit">Create service <Plus size={16}/></button></form></div>
    <section className="dashboard-panel admin-services-list"><div className="panel-title"><h2>Service catalog</h2></div>{services.map(service=><article key={service._id}><div><strong>{service.name}</strong><span>{service.category} · {service.active?'Active':'Inactive'}</span></div><label>PKR<input type="number" min="0" step="0.01" defaultValue={service.basePrice} onBlur={e=>updatePrice(service,e.target.value)}/></label><button onClick={()=>toggleService(service)}>{service.active?'Deactivate':'Reactivate'}</button></article>)}</section>
  </DashboardShell>
}

function TrackPage() {
  const {trackingNumber}=useParams(); const [booking,setBooking]=useState(null); const [searched,setSearched]=useState(trackingNumber&&trackingNumber!=='demo'?trackingNumber:'')
  const search=async()=>{try{const {data}=await api.get(`/bookings/track/${encodeURIComponent(searched)}`);setBooking(data)}catch{setBooking(null)}}
  useEffect(()=>{if(searched)search()},[])
  return <><Navbar/><main className="track-page"><div className="track-card"><span>PUBLIC BOOKING TRACKING</span><h1>Track your booking</h1><div className="service-search"><Search/><input value={searched} onChange={e=>setSearched(e.target.value.toUpperCase())} placeholder="SH-2026-0001"/><button onClick={search}>Track</button></div>{booking&&<div className="track-result"><strong>{booking.trackingNumber}</strong><span>{booking.status}</span><p>{booking.service?.name}</p></div>}</div></main></>
}

export default function App() {
  const {user}=useAuth()
  useEffect(()=>{
    if(!user)return
    const socket=io(import.meta.env.VITE_API_URL || 'http://localhost:5000',{auth:{token:localStorage.getItem('sahulat_token')},transports:['websocket']})
    socket.on('booking:status',()=>window.dispatchEvent(new Event('sahulat-notification')))
    socket.on('booking:new',()=>window.dispatchEvent(new Event('sahulat-notification')))
    socket.on('notification:new',()=>window.dispatchEvent(new Event('sahulat-notification')))
    return()=>socket.disconnect()
  },[user])
  return <BrowserRouter><Routes>
    <Route path="/" element={<Landing/>}/><Route path="/services" element={<Services/>}/><Route path="/services/:id" element={<ServiceDetails/>}/><Route path="/track/:trackingNumber" element={<TrackPage/>}/><Route path="/about" element={<Landing/>}/><Route path="/how-it-works" element={<Landing/>}/>
    <Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/register" element={<AuthPage mode="register"/>}/><Route path="/provider/register" element={<AuthPage mode="register"/>}/>
    <Route element={<ProtectedRoute roles={['customer']}/>}><Route path="/customer/dashboard" element={<CustomerDashboard/>}/><Route path="/customer/bookings" element={<CustomerBookings/>}/><Route path="/customer/bookings/:id" element={<BookingDetail/>}/><Route path="/customer/wallet" element={<WalletPage/>}/><Route path="/customer/transactions/:transactionId" element={<WalletReceipt/>}/><Route path="/customer/payment-success/:transactionId" element={<WalletReceipt success/>}/><Route path="/customer/payment-failed" element={<WalletReceipt/>}/><Route path="/customer/notifications" element={<NotificationsPage/>}/><Route path="/customer/reviews" element={<CustomerReviewsPage/>}/><Route path="/customer/profile" element={<ProfilePage/>}/><Route path="/customer/settings" element={<ProfilePage/>}/></Route>
    <Route element={<ProtectedRoute roles={['provider']}/>}><Route path="/provider/dashboard" element={<ProviderDashboard/>}/><Route path="/provider/jobs" element={<ProviderDashboard/>}/><Route path="/provider/jobs/:id" element={<ProviderDashboard/>}/><Route path="/provider/availability" element={<ProviderAvailabilityPage/>}/><Route path="/provider/earnings" element={<ProviderEarningsPage/>}/><Route path="/provider/reviews" element={<ProviderReviewsPage/>}/><Route path="/provider/notifications" element={<NotificationsPage role="provider"/>}/><Route path="/provider/profile" element={<ProviderDashboard/>}/></Route>
    <Route element={<ProtectedRoute roles={['admin']}/>}><Route path="/admin/dashboard" element={<AdminDashboard/>}/><Route path="/admin/users" element={<AdminUsersPage/>}/><Route path="/admin/providers" element={<AdminDashboard/>}/><Route path="/admin/bookings" element={<AdminBookingsPage/>}/><Route path="/admin/bookings/:id" element={<BookingDetail/>}/><Route path="/admin/services" element={<AdminServicesPage/>}/><Route path="/admin/reviews" element={<AdminReviewsPage/>}/><Route path="/admin/reports" element={<AdminDashboard/>}/><Route path="/admin/notifications" element={<NotificationsPage role="admin"/>}/><Route path="/admin/settings" element={<AdminDashboard/>}/></Route>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes></BrowserRouter>
}
