"""
Sawaed CRM ML API - Local Simulation
تطبيق FastAPI محلي للاختبار بدون سيرفر
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import joblib
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import os
import sys

# Fix NumPy compatibility
try:
    import numpy.core as numpy_core
    sys.modules['numpy._core'] = numpy_core
    if 'numpy.core.multiarray' in sys.modules:
        sys.modules['numpy._core.multiarray'] = sys.modules['numpy.core.multiarray']
    if not hasattr(np, '_core'):
        np._core = numpy_core
except Exception:
    pass

app = FastAPI(
    title="Sawaed CRM ML API - Simulation",
    description="Machine Learning API للـ CRM - Local Testing",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# مسارات النماذج - استخدام النماذج الأصلية من Elzoboon-CRM
SIMULATION_DIR = os.path.dirname(os.path.abspath(__file__))
ELZOBOON_DIR = os.path.join(SIMULATION_DIR, '..', 'Elzoboon-CRM')
MODELS_DIR = ELZOBOON_DIR  # استخدام النماذج الأصلية

# نماذج وهمية للاختبار
lead_scoring_model = None
lead_scoring_le_source = None
lead_scoring_le_agent = None
sales_forecasting_model = None
customer_segmentation_model = None
customer_segmentation_scaler = None

def load_models():
    """تحميل النماذج - استخدام النماذج الأصلية من Elzoboon-CRM"""
    global lead_scoring_model, lead_scoring_le_source, lead_scoring_le_agent
    global sales_forecasting_model, customer_segmentation_model, customer_segmentation_scaler
    
    # محاولة تحميل النماذج الحقيقية من Elzoboon-CRM
    try:
        lead_model_path = os.path.join(ELZOBOON_DIR, 'Lead_scoring', 'lead_scoring_model.pkl')
        if os.path.exists(lead_model_path):
            lead_scoring_model = joblib.load(lead_model_path)
            lead_scoring_le_source = joblib.load(os.path.join(ELZOBOON_DIR, 'Lead_scoring', 'le_source.pkl'))
            lead_scoring_le_agent = joblib.load(os.path.join(ELZOBOON_DIR, 'Lead_scoring', 'le_agent.pkl'))
            print("✅ Loaded real Lead Scoring Model from Elzoboon-CRM")
        else:
            print("⚠️  Lead Scoring models not found in Elzoboon-CRM, using simulated models")
    except Exception as e:
        print(f"⚠️  Could not load Lead Scoring models: {e}")
        print("⚠️  Will use simulated models instead")
    
    try:
        sales_model_path = os.path.join(ELZOBOON_DIR, 'Sales_forecasting', 'sales_forecasting_model.pkl')
        if os.path.exists(sales_model_path):
            sales_forecasting_model = joblib.load(sales_model_path)
            print("✅ Loaded real Sales Forecasting Model from Elzoboon-CRM")
        else:
            print("⚠️  Sales Forecasting model not found, using simulated model")
    except Exception as e:
        print(f"⚠️  Could not load Sales Forecasting model: {e}")
    
    try:
        seg_model_path = os.path.join(ELZOBOON_DIR, 'Customer_segmentation', 'customer_segmentation_model.pkl')
        if os.path.exists(seg_model_path):
            customer_segmentation_model = joblib.load(seg_model_path)
            customer_segmentation_scaler = joblib.load(os.path.join(ELZOBOON_DIR, 'Customer_segmentation', 'customer_segmentation_scaler.pkl'))
            print("✅ Loaded real Customer Segmentation Model from Elzoboon-CRM")
        else:
            print("⚠️  Customer Segmentation models not found, using simulated model")
    except Exception as e:
        print(f"⚠️  Could not load Customer Segmentation models: {e}")
    
    # استخدام نماذج وهمية للاختبار
    print("📝 Using simulated models for testing")
    
    try:
        # إنشاء LabelEncoder بسيط يدوياً (بدون scikit-learn)
        class SimpleEncoder:
            def __init__(self, classes):
                self.classes_ = classes
                self.class_to_index = {cls: i for i, cls in enumerate(classes)}
            
            def transform(self, values):
                return [self.class_to_index.get(v, 0) for v in values]
        
        lead_scoring_le_source = SimpleEncoder(["Website", "Social Media", "Referral", "Email"])
        lead_scoring_le_agent = SimpleEncoder(["Agent1", "Agent2", "Unassigned"])
        
        # نموذج وهمي بسيط - دالة حساب بسيطة
        class SimpleModel:
            def predict_proba(self, X):
                # حساب بسيط: score = f(budget, tags, etc)
                scores = []
                for row in X:
                    budget = row[4] if len(row) > 4 else 0
                    tags_count = row[2] if len(row) > 2 else 0
                    score = min(0.95, max(0.1, (budget / 10000) * 0.4 + (tags_count * 0.1) + 0.3))
                    scores.append([1 - score, score])
                return np.array(scores)
        
        lead_scoring_model = SimpleModel()
        
        print("✅ Using simulated models (simple calculation)")
    except Exception as e:
        print(f"⚠️  Error creating simulated models: {e}")
        print("⚠️  Will use fallback calculation instead")

# Pydantic Models
class Lead(BaseModel):
    id: Optional[int] = None
    name: Optional[str] = None
    source: Optional[str] = "Website"
    agent: Optional[str] = "Unassigned"
    tags: Optional[List[str]] = []
    createdAt: Optional[str] = None
    budget: Optional[float] = 0

class LeadScoringRequest(BaseModel):
    lead: Lead

class SalesForecastRequest(BaseModel):
    start_date: str
    end_date: str
    avg_transactions: Optional[int] = 5

class Customer(BaseModel):
    recency: Optional[int] = 30
    frequency: Optional[int] = 1
    monetary: Optional[float] = 0
    lead_count: Optional[int] = 1
    avg_budget: Optional[float] = 0

class CustomerSegmentRequest(BaseModel):
    customer: Customer

class BatchLeadScoringRequest(BaseModel):
    leads: List[Lead]

# API Endpoints
@app.get("/")
async def home():
    return {
        "message": "Sawaed CRM ML API - Local Simulation",
        "status": "ok",
        "mode": "simulation",
        "endpoints": {
            "health": "/api/health",
            "docs": "/docs",
            "lead_scoring": "/api/lead-scoring",
            "sales_forecast": "/api/sales-forecast",
            "customer_segment": "/api/customer-segment",
            "batch_lead_scoring": "/api/batch-lead-scoring"
        }
    }

@app.get("/api/health")
async def health_check():
    return {
        "status": "ok",
        "mode": "simulation",
        "timestamp": datetime.now().isoformat(),
            "models_loaded": {
            "lead_scoring": True,  # Always available (simulated or real)
            "sales_forecasting": True,  # Simulated
            "customer_segmentation": True  # Simulated
        }
    }

@app.post("/api/lead-scoring")
async def predict_lead_score(request: LeadScoringRequest):
    if lead_scoring_model is None:
        # إذا لم يتم تحميل النموذج، استخدم حساب وهمي
        lead = request.lead
        budget = lead.budget or 0
        tags_count = len(lead.tags) if lead.tags else 0
        
        # حساب وهمي بسيط
        score = min(95, max(10, (budget / 1000) * 10 + tags_count * 5 + 30))
        
        return {
            "success": True,
            "lead_score": round(score, 2),
            "priority": "High" if score > 70 else "Medium" if score > 40 else "Low",
            "mode": "simulation",
            "note": "Using simple calculation (model not loaded)"
        }
    
    try:
        lead = request.lead
        
        source = lead.source or "Website"
        agent = lead.agent or "Unassigned"
        tags = lead.tags or []
        createdAt = lead.createdAt or datetime.now().strftime('%Y-%m-%d')
        budget = lead.budget or 0
        
        # حساب الأيام منذ الإنشاء
        try:
            created_date = pd.to_datetime(createdAt)
            days_since_created = (pd.Timestamp.now() - created_date).days
        except:
            days_since_created = 0
        
        # ترميز
        try:
            if source not in lead_scoring_le_source.classes_:
                source_encoded = 0
            else:
                source_encoded = lead_scoring_le_source.transform([source])[0]
        except:
            source_encoded = 0
        
        try:
            if agent not in lead_scoring_le_agent.classes_:
                agent_encoded = 0
            else:
                agent_encoded = lead_scoring_le_agent.transform([agent])[0]
        except:
            agent_encoded = 0
        
        tags_count = len(tags) if isinstance(tags, list) else 0
        
        # التنبؤ
        features = np.array([[source_encoded, agent_encoded, tags_count, days_since_created, float(budget)]])
        score = lead_scoring_model.predict_proba(features)[0][1] * 100
        
        return {
            "success": True,
            "lead_score": round(score, 2),
            "priority": "High" if score > 70 else "Medium" if score > 40 else "Low",
            "mode": "simulation"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/sales-forecast")
async def predict_sales(request: SalesForecastRequest):
    # Simulation mode - return dummy data
    try:
        start_date = pd.to_datetime(request.start_date)
        end_date = pd.to_datetime(request.end_date)
        dates = pd.date_range(start=start_date, end=end_date, freq='D')
        
        predictions = []
        base_sales = 1000
        
        for date in dates:
            # نموذج وهمي بسيط
            sales = base_sales + np.random.randint(-200, 300)
            predictions.append({
                "date": date.strftime('%Y-%m-%d'),
                "predicted_sales": round(max(0, sales), 2)
            })
        
        total_forecast = sum(p['predicted_sales'] for p in predictions)
        
        return {
            "success": True,
            "mode": "simulation",
            "predictions": predictions,
            "total_forecast": round(total_forecast, 2),
            "average_daily": round(total_forecast / len(predictions), 2)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/customer-segment")
async def predict_segment(request: CustomerSegmentRequest):
    # Simulation mode - return dummy segment
    try:
        customer = request.customer
        
        # نموذج بسيط وهمي
        if customer.monetary > 10000:
            segment = 3  # Platinum
        elif customer.monetary > 5000:
            segment = 2  # Gold
        elif customer.frequency > 5:
            segment = 1  # Silver
        else:
            segment = 0  # Bronze
        
        segment_names = {
            0: "Bronze",
            1: "Silver",
            2: "Gold",
            3: "Platinum"
        }
        
        return {
            "success": True,
            "mode": "simulation",
            "segment": segment,
            "segment_name": segment_names.get(segment, "Unknown")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/batch-lead-scoring")
async def batch_lead_scoring(request: BatchLeadScoringRequest):
    if lead_scoring_model is None:
        raise HTTPException(status_code=500, detail="Lead Scoring model not loaded")
    
    try:
        leads = request.leads
        results = []
        
        for lead in leads:
            try:
                source = lead.source or "Website"
                agent = lead.agent or "Unassigned"
                tags = lead.tags or []
                createdAt = lead.createdAt or datetime.now().strftime('%Y-%m-%d')
                budget = lead.budget or 0
                
                try:
                    created_date = pd.to_datetime(createdAt)
                    days_since_created = (pd.Timestamp.now() - created_date).days
                except:
                    days_since_created = 0
                
                try:
                    if source not in lead_scoring_le_source.classes_:
                        source_encoded = 0
                    else:
                        source_encoded = lead_scoring_le_source.transform([source])[0]
                except:
                    source_encoded = 0
                
                try:
                    if agent not in lead_scoring_le_agent.classes_:
                        agent_encoded = 0
                    else:
                        agent_encoded = lead_scoring_le_agent.transform([agent])[0]
                except:
                    agent_encoded = 0
                
                tags_count = len(tags) if isinstance(tags, list) else 0
                
                features = np.array([[source_encoded, agent_encoded, tags_count, days_since_created, float(budget)]])
                score = lead_scoring_model.predict_proba(features)[0][1] * 100
                
                results.append({
                    "lead_id": lead.id,
                    "name": lead.name,
                    "lead_score": round(score, 2),
                    "priority": "High" if score > 70 else "Medium" if score > 40 else "Low"
                })
            except Exception as e:
                results.append({
                    "lead_id": lead.id,
                    "name": lead.name,
                    "error": str(e)
                })
        
        return {
            "success": True,
            "mode": "simulation",
            "results": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Startup
@app.on_event("startup")
async def startup_event():
    print("🚀 Starting Sawaed CRM ML API - Simulation Mode")
    print("📝 Loading models...")
    load_models()
    print("✅ API ready! Running in simulation mode.")
    print("🌐 API running on: http://localhost:8000")
    print("📚 Docs available at: http://localhost:8000/docs")

if __name__ == "__main__":
    import uvicorn
    print("\n" + "="*60)
    print("🚀 Sawaed CRM ML API - Local Simulation")
    print("="*60)
    print("\n📋 Available at:")
    print("   • API:     http://localhost:8000")
    print("   • Docs:    http://localhost:8000/docs")
    print("   • Health:  http://localhost:8000/api/health")
    print("\n🌐 Frontend:")
    print("   • Open:    index.html in your browser")
    print("   • Note:    ML API will connect automatically")
    print("\n⏹️  Press CTRL+C to stop\n")
    print("="*60 + "\n")
    
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)

