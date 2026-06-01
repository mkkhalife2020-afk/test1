// src/components/UI.jsx
import { useState } from 'react'

const s = {
  btn: {
    base: { display:'inline-flex',alignItems:'center',gap:8,padding:'9px 18px',borderRadius:8,fontSize:14,fontWeight:500,cursor:'pointer',border:'none',transition:'all .15s',fontFamily:'inherit',whiteSpace:'nowrap' },
    gold: { background:'#c9a84c',color:'#09090f' },
    outline: { background:'transparent',border:'1px solid rgba(201,168,76,0.3)',color:'#c9a84c' },
    ghost: { background:'transparent',border:'1px solid rgba(255,255,255,0.08)',color:'#9e98b8' },
    danger: { background:'rgba(248,113,113,0.1)',border:'1px solid rgba(248,113,113,0.4)',color:'#f87171' },
    green: { background:'rgba(52,211,153,0.1)',border:'1px solid rgba(52,211,153,0.4)',color:'#34d399' },
    sm: { padding:'5px 12px',fontSize:13 },
    lg: { padding:'12px 28px',fontSize:16 },
  },
  input: { background:'#22222e',border:'1px solid rgba(255,255,255,0.08)',color:'#f0ecff',padding:'10px 14px',borderRadius:8,fontSize:14,width:'100%',outline:'none',fontFamily:'inherit',transition:'border .15s' },
  card: { background:'#111118',border:'1px solid rgba(201,168,76,0.15)',borderRadius:14,padding:20 },
  badge: {
    base: { display:'inline-flex',alignItems:'center',padding:'3px 10px',borderRadius:20,fontSize:12,fontWeight:600,gap:4 },
    green: { background:'rgba(52,211,153,0.12)',color:'#34d399',border:'1px solid rgba(52,211,153,0.3)' },
    red: { background:'rgba(248,113,113,0.12)',color:'#f87171',border:'1px solid rgba(248,113,113,0.3)' },
    gold: { background:'rgba(201,168,76,0.12)',color:'#c9a84c',border:'1px solid rgba(201,168,76,0.3)' },
    blue: { background:'rgba(96,165,250,0.12)',color:'#60a5fa',border:'1px solid rgba(96,165,250,0.3)' },
    gray: { background:'rgba(255,255,255,0.05)',color:'#9e98b8',border:'1px solid rgba(255,255,255,0.1)' },
  },
}

export function Btn({ variant='gold', size='', onClick, children, disabled, style={}, type='button', ...rest }) {
  const vs = variant==='gold'?s.btn.gold:variant==='outline'?s.btn.outline:variant==='ghost'?s.btn.ghost:variant==='danger'?s.btn.danger:variant==='green'?s.btn.green:s.btn.ghost
  const sz = size==='sm'?s.btn.sm:size==='lg'?s.btn.lg:{}
  return (
    <button type={type} onClick={onClick} disabled={disabled} {...rest}
      style={{...s.btn.base,...vs,...sz,opacity:disabled?.5:1,cursor:disabled?'not-allowed':'pointer',...style}}>
      {children}
    </button>
  )
}

export function Input({ label, error, style={}, ...props }) {
  return (
    <div style={{display:'flex',flexDirection:'column',gap:6}}>
      {label && <Label>{label}</Label>}
      <input style={{...s.input,...style,borderColor:error?'#f87171':undefined,...(props.onFocus?{}:{})}} {...props}
        onFocus={e=>e.target.style.borderColor='#c9a84c'}
        onBlur={e=>e.target.style.borderColor=error?'#f87171':'rgba(255,255,255,0.08)'}
      />
      {error && <span style={{fontSize:12,color:'#f87171'}}>{error}</span>}
    </div>
  )
}

export function Select({ label, children, style={}, ...props }) {
  return (
    <div style={{display:'flex',flexDirection:'column',gap:6}}>
      {label && <Label>{label}</Label>}
      <select style={{...s.input,...style,cursor:'pointer'}} {...props}>{children}</select>
    </div>
  )
}

export function Textarea({ label, rows=4, style={}, ...props }) {
  return (
    <div style={{display:'flex',flexDirection:'column',gap:6}}>
      {label && <Label>{label}</Label>}
      <textarea rows={rows} style={{...s.input,resize:'vertical',...style}} {...props}/>
    </div>
  )
}

export function Label({ children }) {
  return <span style={{fontSize:12,color:'#5a5470',fontWeight:500,textTransform:'uppercase',letterSpacing:'.05em'}}>{children}</span>
}

export function Card({ children, style={}, ...props }) {
  return <div style={{...s.card,...style}} {...props}>{children}</div>
}

export function Badge({ variant='gray', children, style={} }) {
  const vs = s.badge[variant]||s.badge.gray
  return <span style={{...s.badge.base,...vs,...style}}>{children}</span>
}

export function StatCard({ label, value, color='#c9a84c', sub }) {
  return (
    <div style={{background:'#18181f',border:'1px solid rgba(255,255,255,0.06)',borderRadius:12,padding:18}}>
      <div style={{fontSize:12,color:'#5a5470',fontWeight:500,textTransform:'uppercase',letterSpacing:'.05em',marginBottom:6}}>{label}</div>
      <div style={{fontSize:32,fontWeight:700,color,lineHeight:1}}>{value}</div>
      {sub && <div style={{fontSize:12,color:'#9e98b8',marginTop:6}}>{sub}</div>}
    </div>
  )
}

export function Modal({ title, onClose, children, width=520 }) {
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.75)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,padding:20}}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{background:'#111118',border:'1px solid rgba(201,168,76,0.2)',borderRadius:16,padding:28,width:'100%',maxWidth:width,maxHeight:'90vh',overflowY:'auto',boxShadow:'0 20px 60px rgba(0,0,0,0.6)'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:22}}>
          <h3 style={{fontSize:18,fontWeight:600}}>{title}</h3>
          <button onClick={onClose} style={{background:'rgba(255,255,255,0.06)',border:'none',color:'#9e98b8',borderRadius:6,width:30,height:30,cursor:'pointer',fontSize:16}}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Spinner({ size=20, color='#c9a84c' }) {
  return (
    <div style={{width:size,height:size,border:`2px solid rgba(201,168,76,0.2)`,borderTopColor:color,borderRadius:'50%',animation:'spin .7s linear infinite',display:'inline-block'}}/>
  )
}

export function Progress({ value, max=100, color='#c9a84c' }) {
  const pct = Math.round((value/max)*100)
  return (
    <div style={{height:6,background:'#22222e',borderRadius:3,overflow:'hidden'}}>
      <div style={{height:'100%',width:`${pct}%`,background:color,borderRadius:3,transition:'width .4s ease'}}/>
    </div>
  )
}

export function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div style={{textAlign:'center',padding:'60px 20px',color:'#5a5470'}}>
      <div style={{fontSize:48,marginBottom:12}}>{icon}</div>
      <div style={{fontSize:18,fontWeight:600,color:'#9e98b8',marginBottom:6}}>{title}</div>
      {subtitle && <div style={{fontSize:14,marginBottom:20}}>{subtitle}</div>}
      {action}
    </div>
  )
}

export function SectionHeader({ title, children }) {
  return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20}}>
      <h2 style={{fontSize:20,fontWeight:600}}>{title}</h2>
      <div style={{display:'flex',gap:8,alignItems:'center'}}>{children}</div>
    </div>
  )
}

export function Table({ headers, children, loading }) {
  return (
    <div style={{overflow:'auto'}}>
      <table style={{width:'100%',borderCollapse:'collapse',fontSize:14}}>
        <thead>
          <tr>
            {headers.map(h=>(
              <th key={h} style={{textAlign:'left',padding:'10px 14px',color:'#5a5470',fontWeight:500,fontSize:12,textTransform:'uppercase',letterSpacing:'.05em',borderBottom:'1px solid rgba(255,255,255,0.06)',whiteSpace:'nowrap'}}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={headers.length} style={{textAlign:'center',padding:40}}><Spinner/></td></tr>
          ) : children}
        </tbody>
      </table>
    </div>
  )
}

export function Td({ children, style={} }) {
  return <td style={{padding:'11px 14px',borderBottom:'1px solid rgba(255,255,255,0.04)',verticalAlign:'middle',...style}}>{children}</td>
}

// Inject CSS animation
const styleEl = document.createElement('style')
styleEl.textContent = `@keyframes spin{to{transform:rotate(360deg)}} select option{background:#18181f}`
document.head.appendChild(styleEl)
