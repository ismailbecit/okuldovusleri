function after_load()
{
   gotoAndStop("title");
}
stop();
sndCancel = new Sound();
sndCancel.attachSound("cancel.wav");
sndDead = new Sound();
sndDead.attachSound("dead.wav");
sndMessage = new Sound();
sndMessage.attachSound("message.wav");
sndPunch = new Sound();
sndPunch.attachSound("punch.wav");
sndSelect = new Sound();
sndSelect.attachSound("select.wav");
sndMove = new Sound();
sndMove.attachSound("tomove.wav");
