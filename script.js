// عناصر DOM
const fileInput = document.getElementById('fileInput');
const resultImage = document.getElementById('resultImage');
const resultText = document.getElementById('resultText');
const resultEmoji = document.getElementById('resultEmoji');
const placeholderText = document.getElementById('placeholderText');
const mapBtn = document.getElementById('mapBtn');
const resetBtn = document.getElementById('resetBtn');
const loadingContainer = document.getElementById('loadingContainer');
const loadingProgress = document.getElementById('loadingProgress');
const loadingText = document.getElementById('loadingText');
const uploadArea = document.getElementById('uploadArea');
const dropdownContent = document.getElementById('dropdownContent');
const dropdownIcon = document.getElementById('dropdownIcon');

let mobilenetModel;
let cocoModel;
let modelsLoaded = false;

// تحديث شريط التقدم
function updateProgress(percentage, message) {
    loadingProgress.style.width = percentage + '%';
    loadingText.textContent = message + ' (' + percentage + '%)';
}

// قاعدة بيانات المواد المحسنة
const recyclableMaterials = {
    'glass': { 
        labels: ['bottle', 'glass', 'jar', 'wine glass', 'beer glass', 'drinking glass', 'glass bottle', 'mason jar'],
        threshold: 0.12
    },
    'aluminum': { 
        labels: ['can', 'aluminum can', 'soda can', 'beer can', 'drink can', 'aluminum', 'tin can', 'metal can'],
        threshold: 0.12
    },
    'paper': { 
        labels: ['paper', 'newspaper', 'magazine', 'book', 'notebook', 'envelope', 'mail', 'card', 'paper bag'],
        threshold: 0.12
    },
    'cardboard': { 
        labels: ['cardboard', 'cardboard box', 'pizza box', 'cereal box', 'package', 'carton', 'box'],
        threshold: 0.12
    },
    'plastic_bottles': { 
        labels: ['plastic bottle', 'bottle', 'water bottle', 'soda bottle', 'drink bottle'],
        threshold: 0.15
    },
    'plastic_containers': { 
        labels: ['plastic container', 'container', 'tupperware', 'food container'],
        threshold: 0.15
    }
};

const nonRecyclableMaterials = {
    'food_waste': { 
        labels: ['food', 'apple', 'banana', 'orange', 'fruit', 'vegetable', 'organic', 'bread', 'meat'],
        threshold: 0.12
    },
    'contaminated': { 
        labels: ['pizza', 'sandwich', 'hamburger', 'hotdog', 'food waste', 'greasy'],
        threshold: 0.12
    },
    'hygiene': { 
        labels: ['diaper', 'napkin', 'tissue', 'paper towel', 'toilet paper', 'sanitary'],
        threshold: 0.12
    },
    'styrofoam': { 
        labels: ['styrofoam', 'foam', 'packing material', 'packing peanut', 'polystyrene'],
        threshold: 0.12
    },
    'plastic_bags': { 
        labels: ['plastic bag', 'garbage bag', 'trash bag', 'shopping bag', 'bag'],
        threshold: 0.15
    },
    'cups': { 
        labels: ['cup', 'coffee cup', 'disposable cup', 'paper cup'],
        threshold: 0.15
    }
};

// تحسين دقة التحليل
function checkRecyclability(mobilenetPredictions, cocoPredictions) {
    let recyclableScore = 0;
    let nonRecyclableScore = 0;

    // تحليل نتائج MobileNet
    mobilenetPredictions.forEach(prediction => {
        // البحث في المواد القابلة للتدوير
        for (const [material, data] of Object.entries(recyclableMaterials)) {
            if (data.labels.some(label => prediction.className.toLowerCase().includes(label)) && 
                prediction.probability > data.threshold) {
                recyclableScore += prediction.probability * 1.2;
            }
        }

        // البحث في المواد غير القابلة للتدوير
        for (const [material, data] of Object.entries(nonRecyclableMaterials)) {
            if (data.labels.some(label => prediction.className.toLowerCase().includes(label)) && 
                prediction.probability > data.threshold) {
                nonRecyclableScore += prediction.probability * 1.1;
            }
        }
    });

    // تحليل نتائج COCO-SSD
    cocoPredictions.forEach(prediction => {
        // البحث في المواد القابلة للتدوير
        for (const [material, data] of Object.entries(recyclableMaterials)) {
            if (data.labels.some(label => prediction.class.toLowerCase().includes(label)) && 
                prediction.score > data.threshold) {
                recyclableScore += prediction.score * 1.3;
            }
        }

        // البحث في المواد غير القابلة للتدوير
        for (const [material, data] of Object.entries(nonRecyclableMaterials)) {
            if (data.labels.some(label => prediction.class.toLowerCase().includes(label)) && 
                prediction.score > data.threshold) {
                nonRecyclableScore += prediction.score * 1.2;
            }
        }
    });

    // منطق محسن للقرار مع عتبات أكثر دقة
    const totalScore = recyclableScore + nonRecyclableScore;
    
    if (totalScore === 0) {
        return false;
    }

    const recyclableRatio = recyclableScore / totalScore;

    // استخدام عتبات أكثر دقة مع مراعاة السياق
    if (recyclableRatio > 0.65) {
        return true;
    } else if (nonRecyclableScore > 0.5) {
        return false;
    } else {
        // إذا لم تكن النتيجة واضحة، نعتبرها غير قابلة للتدوير للسلامة
        return false;
    }
}

// تحميل النماذج مع شريط تقدم محسن
async function loadModels() {
    try {
        loadingContainer.style.display = 'block';
        
        // محاكاة تقدم أكثر واقعية
        const progressSteps = [
            { progress: 10, message: 'جاري تهيئة النظام' },
            { progress: 25, message: 'جاري تحميل MobileNet' },
            { progress: 50, message: 'جاري تحميل COCO-SSD' },
            { progress: 75, message: 'جاري تكامل النماذج' },
            { progress: 90, message: 'جاري الانتهاء من التهيئة' },
            { progress: 100, message: 'جاهز للاستخدام' }
        ];

        for (const step of progressSteps) {
            updateProgress(step.progress, step.message);
            
            if (step.progress === 25) {
                mobilenetModel = await mobilenet.load();
            } else if (step.progress === 50) {
                cocoModel = await cocoSsd.load();
            }
            
            // محاكاة وقت التحميل
            await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));
        }
        
        modelsLoaded = true;
        
        // إخفاء شريط التحميل بعد تأخير قصير
        setTimeout(() => {
            loadingContainer.style.display = 'none';
            
            // تمكين رفع الملفات بعد تحميل النماذج
            fileInput.disabled = false;
            uploadArea.classList.add('active');
        }, 800);
        
    } catch (error) {
        console.error('Error loading models:', error);
        loadingText.textContent = 'خطأ في تحميل النماذج - جاري إعادة المحاولة';
        setTimeout(loadModels, 3000);
    }
}

// تحليل الصورة
async function analyzeImage(imageData) {
    if (!modelsLoaded) {
        alert('الرجاء الانتظار حتى اكتمال تحميل النماذج');
        return;
    }

    loadingContainer.style.display = 'block';
    loadingText.textContent = 'جاري تحليل الصورة...';
    loadingProgress.style.width = '0%';

    const img = new Image();
    img.src = imageData;

    img.onload = async () => {
        try {
            // محاكاة تقدم التحليل
            const analysisSteps = [
                { progress: 20, message: 'جاري معالجة الصورة' },
                { progress: 50, message: 'جاري تحليل MobileNet' },
                { progress: 70, message: 'جاري تحليل COCO-SSD' },
                { progress: 90, message: 'جاري تحديد قابلية التدوير' }
            ];

            for (const step of analysisSteps) {
                updateProgress(step.progress, step.message);
                
                if (step.progress === 50) {
                    var mobilenetPredictions = await mobilenetModel.classify(img);
                } else if (step.progress === 70) {
                    var cocoPredictions = await cocoModel.detect(img);
                }
                
                await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 300));
            }

            const isRecyclable = checkRecyclability(mobilenetPredictions, cocoPredictions);

            // عرض النتائج
            resultImage.src = imageData;
            resultImage.style.display = 'block';
            placeholderText.style.display = 'none';

            if (isRecyclable) {
                resultText.textContent = '🎉 قابل لإعادة التدوير ♻️';
                resultText.className = 'result-text recyclable';
                resultEmoji.textContent = '♻️';
                mapBtn.classList.remove('hidden');
            } else {
                resultText.textContent = '❌ غير قابل لإعادة التدوير';
                resultText.className = 'result-text not-recyclable';
                resultEmoji.textContent = '🚫';
                mapBtn.classList.add('hidden');
            }

            // إظهار زر المسح الجديد
            resetBtn.classList.remove('hidden');

            updateProgress(100, 'اكتمل التحليل');
            await new Promise(resolve => setTimeout(resolve, 500));
            loadingContainer.style.display = 'none';
            switchTab('scan');

        } catch (error) {
            console.error('Error analyzing image:', error);
            loadingText.textContent = 'خطأ في تحليل الصورة';
            setTimeout(() => {
                loadingContainer.style.display = 'none';
            }, 2000);
        }
    };
}

// تبديل التبويبات
function switchTab(tabName) {
    document.querySelectorAll('.tab-pane').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });

    document.getElementById(tabName).classList.add('active');
    document.querySelector(`.tab-btn:nth-child(${getTabIndex(tabName)})`).classList.add('active');
    document.querySelector(`.nav-item:nth-child(${getTabIndex(tabName)})`).classList.add('active');
}

function getTabIndex(tabName) {
    const tabs = ['scan', 'examples', 'tips', 'info'];
    return tabs.indexOf(tabName) + 1;
}

// إعادة تعيين الماسح
function resetScanner() {
    resultImage.style.display = 'none';
    placeholderText.style.display = 'block';
    resultText.textContent = '';
    resultEmoji.textContent = '';
    mapBtn.classList.add('hidden');
    resetBtn.classList.add('hidden');
    fileInput.value = '';
}

// تبديل القائمة المنسدلة
function toggleDropdown() {
    dropdownContent.classList.toggle('expanded');
    dropdownIcon.classList.toggle('rotated');
}

// event listeners
fileInput.addEventListener('change', function(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            analyzeImage(e.target.result);
        };
        reader.readAsDataURL(file);
    }
});

mapBtn.addEventListener('click', function() {
    window.open('https://www.google.com/maps/search/recycling+centers+near+me', '_blank');
});

resetBtn.addEventListener('click', resetScanner);

// بدء التحميل
loadModels();