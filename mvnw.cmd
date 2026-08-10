@echo off
set WRAPPER_LAUNCHER="%~dp0.mvn\wrapper\maven-wrapper.jar"
java %MAVEN_OPTS% -jar %WRAPPER_LAUNCHER% %*
