# 反曲弓姿勢監看（原型）

手機瀏覽器打開，用 MediaPipe Pose 抓骨架，滿弓時跟自己的基準箭比對，姿勢跑掉就語音提醒。每回合可在靶面點落點，給中文建議。

- 純前端，資料只存在自己的瀏覽器（localStorage）。
- 姿勢模型：MediaPipe Pose Landmarker lite（`@mediapipe/tasks-vision` 0.10.21，Apache-2.0），以 base64 存成 `pose_model_b64.txt`。
