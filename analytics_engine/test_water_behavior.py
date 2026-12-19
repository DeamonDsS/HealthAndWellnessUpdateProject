from water_behavior_service import classify

def test_missing_days_count_as_zero():
    # ดื่ม 3000 แค่ 2 วันจาก 7 ต้องไม่ได้เป็น Consistent
    cluster, label, *_ = classify([3000, 3000, 0, 0, 0, 0, 0], 2000)
    assert label == "Low Drinker"

def test_consistent():
    cluster, label, *_ = classify([2100, 2200, 2000, 2300, 2100, 2000, 2400], 2000)
    assert cluster == 2

def test_kidney_patient_goal_not_penalized():
    # เป้า 900 ml ดื่ม ~950 ทุกวัน ต้องไม่ถูกตีเป็น Low
    cluster, *_ = classify([950] * 7, 900)
    assert cluster == 2