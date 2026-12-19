import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { Hotel, LogOut, Menu, X, CalendarDays, BedDouble, LayoutDashboard } from "lucide-react";
import api from "./api";

function App() {
  const [user, setUser] = useState(null);
  const [menu, setMenu] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    if (localStorage.getItem("hotelpro_token")) api.get("/auth/me").then(r => setUser(r.data.user)).catch(() => {
      localStorage.removeItem("hotelpro_token");
    });
  }, []);
  const logout = () => { localStorage.removeItem("hotelpro_token"); setUser(null); navigate("/"); };
  const onLogin = u => setUser(u);
  return <div className="app-shell">
    <header className="topbar"><Link to="/" className="brand"><span className="brand-icon"><Hotel size={21}/></span>Hotel<span>Pro</span></Link>
      <button className="menu-toggle" onClick={() => setMenu(!menu)} aria-label="Toggle navigation">{menu ? <X/> : <Menu/>}</button>
      <nav className={menu ? "nav open" : "nav"}>
        <NavLink to="/" onClick={() => setMenu(false)}>Home</NavLink><NavLink to="/rooms" onClick={() => setMenu(false)}>Explore rooms</NavLink>
        {user && <NavLink to="/bookings" onClick={() => setMenu(false)}>My bookings</NavLink>}
        {user?.role === "admin" && <NavLink to="/admin" onClick={() => setMenu(false)}>Admin</NavLink>}
        {user ? <button className="nav-logout" onClick={logout}><LogOut size={16}/> Logout</button> : <Link className="login-link" to="/login">Sign in</Link>}
      </nav>
    </header>
    <main><Routes>
      <Route path="/" element={<Home/>}/><Route path="/rooms" element={<Rooms user={user}/>}/>
      <Route path="/login" element={<Auth mode="login" onLogin={onLogin}/>}/>
      <Route path="/register" element={<Auth mode="register" onLogin={onLogin}/>}/>
      <Route path="/bookings" element={<Bookings user={user}/>}/>
      <Route path="/admin" element={<Admin user={user}/>}/>
      <Route path="*" element={<div className="container"><h2>Page not found</h2><Link to="/">Return home</Link></div>}/>
    </Routes></main>
    <footer><div className="brand"><Hotel size={20}/> Hotel<span>Pro</span></div><p>Thoughtful stays. Seamless management.</p><small>© {new Date().getFullYear()} HotelPro. Demo project.</small></footer>
  </div>;
}
function Home() {
 return <><section className="hero"><div className="hero-content"><span className="eyebrow">YOUR NEXT STAY STARTS HERE</span><h1>Find a stay that<br/><em>feels like yours.</em></h1><p>Discover comfortable rooms, simple reservations and a better way to travel.</p><Link className="primary-btn" to="/rooms">Explore rooms <span>→</span></Link></div><div className="hero-art"><div className="hero-photo"></div><div className="floating-note"><strong>Stay easy.</strong><small>Every detail, taken care of.</small></div></div></section>
 <section className="container features"><div><span className="feature-icon"><BedDouble/></span><h3>Handpicked rooms</h3><p>Browse room options with clear pricing and amenities.</p></div><div><span className="feature-icon"><CalendarDays/></span><h3>Simple booking</h3><p>Choose your dates and manage your reservations.</p></div><div><span className="feature-icon"><LayoutDashboard/></span><h3>Smart management</h3><p>Admin tools help keep hotel operations organized.</p></div></section></>;
}
function Rooms({ user }) {
 const [rooms,setRooms] = useState([]), [loading,setLoading] = useState(true), [error,setError] = useState("");
 const [dates,setDates] = useState({checkIn:"",checkOut:""}), [notice,setNotice] = useState("");
 const load = () => api.get("/rooms").then(r=>setRooms(r.data)).catch(e=>setError(e.response?.data?.message || "Could not load rooms. Is the server running?")).finally(()=>setLoading(false));
 useEffect(()=>{load()},[]);
 const book = async room => {
   setNotice("");
   if (!user) { setNotice("Please sign in before booking."); return; }
   if (!dates.checkIn || !dates.checkOut) { setNotice("Select check-in and check-out dates first."); return; }
   const guests = Number(prompt("How many guests?") || 1);
   try { await api.post("/bookings",{roomId:room._id,...dates,guests}); setNotice("Booking confirmed! View it under My bookings."); }
   catch(e){setNotice(e.response?.data?.message || "Booking failed.");}
 };
 return <section className="container page"><div className="page-heading"><span className="eyebrow">MAKE YOURSELF AT HOME</span><h1>Explore our rooms</h1><p>Find the right space for your next visit.</p></div>
 <div className="date-filter"><label>Check-in<input type="date" min={new Date().toISOString().slice(0,10)} value={dates.checkIn} onChange={e=>setDates({...dates,checkIn:e.target.value})}/></label><label>Check-out<input type="date" min={dates.checkIn || new Date().toISOString().slice(0,10)} value={dates.checkOut} onChange={e=>setDates({...dates,checkOut:e.target.value})}/></label></div>
 {notice && <p className="notice">{notice}</p>}{loading?<p>Loading rooms…</p>:error?<p className="notice error">{error}</p>:<div className="room-grid">{rooms.map(room=><article className="room-card" key={room._id}><div className="room-image" style={{backgroundImage:room.imageUrl?`url(${room.imageUrl})`:undefined}}><span>{room.type}</span></div><div className="room-info"><div className="room-title"><h3>{room.name}</h3><strong>₹{room.pricePerNight.toLocaleString("en-IN")}<small> / night</small></strong></div><p>{room.description || "A comfortable room designed for a relaxing stay."}</p><div className="amenities">{(room.amenities || []).slice(0,4).map(a=><span key={a}>{a}</span>)}<span>Up to {room.capacity} guests</span></div><button className="primary-btn full" onClick={()=>book(room)}>Book this room</button></div></article>)}</div>}
 </section>;
}
function Auth({mode,onLogin}) {
 const [form,setForm]=useState({name:"",email:"",password:""}),[error,setError]=useState("");
 const navigate=useNavigate();
 const submit=async e=>{e.preventDefault();setError("");try{const {data}=await api.post(`/auth/${mode}`,form);localStorage.setItem("hotelpro_token",data.token);onLogin(data.user);navigate(data.user.role==="admin"?"/admin":"/rooms");}catch(e){setError(e.response?.data?.message||"Authentication failed.");}};
 return <section className="auth-wrap"><form className="auth-card" onSubmit={submit}><span className="eyebrow">WELCOME TO HOTELPRO</span><h1>{mode==="login"?"Welcome back":"Create your account"}</h1><p>{mode==="login"?"Sign in to manage your stay.":"Join us to make your next stay simple."}</p>{mode==="register"&&<label>Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>}<label>Email address<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Password<input type="password" minLength="8" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>{error&&<p className="notice error">{error}</p>}<button className="primary-btn full">{mode==="login"?"Sign in":"Create account"}</button><p className="switch-auth">{mode==="login"?"New to HotelPro?":"Already have an account?"} <Link to={mode==="login"?"/register":"/login"}>{mode==="login"?"Create account":"Sign in"}</Link></p></form></section>;
}
function Bookings({user}) {
 const [items,setItems]=useState([]),[error,setError]=useState("");
 const load=()=>api.get("/bookings/mine").then(r=>setItems(r.data)).catch(e=>setError(e.response?.data?.message||"Please sign in to see bookings."));
 useEffect(()=>{if(user)load()},[user]);
 const cancel=async id=>{try{await api.patch(`/bookings/${id}/cancel`);load()}catch(e){setError(e.response?.data?.message||"Could not cancel booking.")}};
 if(!user)return <div className="container page"><h1>Your bookings</h1><p>Please <Link to="/login">sign in</Link> to view your bookings.</p></div>;
 return <section className="container page"><div className="page-heading"><span className="eyebrow">YOUR TRAVEL, ORGANIZED</span><h1>My bookings</h1></div>{error&&<p className="notice error">{error}</p>}{items.length===0?<div className="empty-state">No bookings yet. <Link to="/rooms">Explore rooms</Link></div>:<div className="table-wrap"><table><thead><tr><th>Room</th><th>Dates</th><th>Guests</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>{items.map(b=><tr key={b._id}><td>{b.room?.name||"Room"}</td><td>{new Date(b.checkIn).toLocaleDateString()} – {new Date(b.checkOut).toLocaleDateString()}</td><td>{b.guests}</td><td>₹{b.totalAmount.toLocaleString("en-IN")}</td><td><span className={`status ${b.status}`}>{b.status}</span></td><td>{b.status==="confirmed"&&<button className="text-btn" onClick={()=>cancel(b._id)}>Cancel</button>}</td></tr>)}</tbody></table></div>}</section>;
}
function Admin({user}) {
 const [summary,setSummary]=useState(null),[bookings,setBookings]=useState([]),[rooms,setRooms]=useState([]),[error,setError]=useState("");
 const [room,setRoom]=useState({name:"",type:"Deluxe",description:"",pricePerNight:"",capacity:2,imageUrl:"",amenities:"Wi-Fi, Air conditioning"});
 const load=()=>Promise.all([api.get("/bookings/admin/summary"),api.get("/bookings/admin/all"),api.get("/rooms")]).then(([s,b,r])=>{setSummary(s.data);setBookings(b.data);setRooms(r.data)}).catch(e=>setError(e.response?.data?.message||"Admin access required."));
 useEffect(()=>{if(user?.role==="admin")load()},[user]);
 const addRoom=async e=>{e.preventDefault();try{await api.post("/rooms",{...room,pricePerNight:Number(room.pricePerNight),capacity:Number(room.capacity),amenities:room.amenities.split(",").map(x=>x.trim()).filter(Boolean)});setRoom({name:"",type:"Deluxe",description:"",pricePerNight:"",capacity:2,imageUrl:"",amenities:"Wi-Fi, Air conditioning"});load()}catch(e){setError(e.response?.data?.message||"Could not add room.")}};
 if(user?.role!=="admin")return <div className="container page"><h1>Admin dashboard</h1><p>This page is available to admin accounts only.</p></div>;
 return <section className="container page"><div className="page-heading"><span className="eyebrow">HOTEL OPERATIONS</span><h1>Admin dashboard</h1><p>Monitor bookings and manage your room inventory.</p></div>{error&&<p className="notice error">{error}</p>}
 {summary&&<div className="stats-grid">{[["Active rooms",summary.rooms],["Confirmed bookings",summary.bookings],["Guests",summary.guests],["Booking value",`₹${summary.revenue.toLocaleString("en-IN")}`]].map(([k,v])=><div className="stat-card" key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>}
 <div className="admin-grid"><form className="panel" onSubmit={addRoom}><h2>Add a room</h2>{["name","description","pricePerNight","capacity","imageUrl","amenities"].map(k=><label key={k}>{k==="pricePerNight"?"Price per night":k[0].toUpperCase()+k.slice(1)}<input required={["name","pricePerNight"].includes(k)} type={["pricePerNight","capacity"].includes(k)?"number":"text"} value={room[k]} onChange={e=>setRoom({...room,[k]:e.target.value})}/></label>)}<label>Room type<select value={room.type} onChange={e=>setRoom({...room,type:e.target.value})}><option>Deluxe</option><option>Standard</option><option>Suite</option><option>Family</option></select></label><button className="primary-btn full">Add room</button></form>
 <div className="panel"><h2>Room inventory</h2>{rooms.map(r=><div className="inventory-row" key={r._id}><div><strong>{r.name}</strong><small>{r.type} · ₹{r.pricePerNight}/night</small></div><button className="text-btn" onClick={async()=>{await api.delete(`/rooms/${r._id}`);load()}}>Archive</button></div>)}</div></div>
 <div className="panel bookings-panel"><h2>Recent bookings</h2><div className="table-wrap"><table><thead><tr><th>Guest</th><th>Room</th><th>Dates</th><th>Amount</th><th>Status</th></tr></thead><tbody>{bookings.map(b=><tr key={b._id}><td>{b.user?.name||"Guest"}<small className="cell-sub">{b.user?.email}</small></td><td>{b.room?.name||"—"}</td><td>{new Date(b.checkIn).toLocaleDateString()} – {new Date(b.checkOut).toLocaleDateString()}</td><td>₹{b.totalAmount}</td><td><span className={`status ${b.status}`}>{b.status}</span></td></tr>)}</tbody></table></div></div>
 </section>;
}
export default App;
