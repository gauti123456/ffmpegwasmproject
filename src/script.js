
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';

const ffmpeg = new FFmpeg();
await ffmpeg.load();

const message = document.getElementById('message');
ffmpeg.on('log', ({ type, message: msg }) => {
  console.log('FFmpeg message:', type, msg);
});
ffmpeg.on("progress", ({ progress, time }) => {
  message.innerHTML = `${(progress * 100).toFixed(2)} %, time: ${(time / 1000000).toFixed(2)} s`;
});
console.log('FFmpeg is ready to use:', ffmpeg.loaded);

const loader = document.getElementById('loader');
const convertButton = document.getElementById('convert-button');
const videoInput = document.getElementById('video-input');
const videoPlayer = document.getElementById('video-player');
const fileNameDisplay = document.getElementById('file-name');

const trimControls = document.getElementById('trim-controls');
const startTimeSlider = document.getElementById('start-time');
const durationSlider = document.getElementById('duration');
const startTimeLabel = document.getElementById('start-time-label');
const durationLabel = document.getElementById('duration-label');

let videoDuration = 0;

videoInput.addEventListener('change', () => {
  const file = videoInput.files[0];
  if (file) {
    const videoUrl = URL.createObjectURL(file);
    videoPlayer.src = videoUrl;
    videoPlayer.load();

    videoPlayer.addEventListener('loadedmetadata', () => {
      videoDuration = videoPlayer.duration;

      // Set slider max values
      startTimeSlider.max = videoDuration.toFixed(1);
      durationSlider.max = Math.min(10, videoDuration).toFixed(1); // GIFs can be max 10s or video length

      // Show the trim controls
      trimControls.classList.remove('hidden');
    });

    videoPlayer.addEventListener('loadeddata', () => {
      videoPlayer.play();
    });

    fileNameDisplay.textContent = file.name;
  } else {
    fileNameDisplay.textContent = 'No file chosen';
    trimControls.classList.add('hidden');
  }
});

startTimeSlider.addEventListener('input', () => {
  startTimeLabel.textContent = startTimeSlider.value;
  const remaining = videoDuration - parseFloat(startTimeSlider.value);
  durationSlider.max = Math.min(10, remaining).toFixed(1);
});

durationSlider.addEventListener('input', () => {
  durationLabel.textContent = durationSlider.value;
});

const convertToGif = async (videoFile, start, duration) => {
  if (!ffmpeg.loaded) {
    await ffmpeg.load();
  }
  try {
    const fileData = await fetchFile(videoFile);
    await ffmpeg.writeFile('input.mp4', fileData);

    // Run FFmpeg command with dynamic start and duration
    await ffmpeg.exec([
      '-ss', start.toString(),
      '-i', 'input.mp4',
      '-t', duration.toString(),
      '-f', 'gif',
      'output.gif'
    ]);

    const data = await ffmpeg.readFile('output.gif');
    const gifBlob = new Blob([data.buffer], { type: 'image/gif' });
    return URL.createObjectURL(gifBlob);
  } catch (error) {
    console.error(error);
  }
};

convertButton.addEventListener('click', async () => {
  if (videoInput.files.length === 0) {
    alert('Please select a video file first.');
    return;
  }

  loader.classList.remove('hidden');
  const videoFile = videoInput.files[0];
  const start = parseFloat(startTimeSlider.value);
  const duration = parseFloat(durationSlider.value);
  const gifUrl = await convertToGif(videoFile, start, duration);
  document.getElementById('output-gif').src = gifUrl;
  loader.classList.add('hidden');
});
